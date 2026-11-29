import User from "../models/model.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!email || !name || !password) {
            return res.status(400).json({
                message: "All fields are required",
            });
        }

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(409).json({
                message: "User already exists",
            });
        }

        const hashedpassword = await bcrypt.hash(password, 10);

        await User.create({
            name,
            email,
            password: hashedpassword,
        });

        return res.status(201).json({
            message: "User created successfully",
        });
    } catch (error) {
        return res.status(500).json({ message: error.message || "Registration failed" });
    }
};

export const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and Password both are required.",
            });
        }

        const user = await User.findOne({ email });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password.",
            });
        }

        const ispasswordcorrect = await bcrypt.compare(password, user.password);

        if (!ispasswordcorrect) {
            return res.status(401).json({
                message: "Invalid email or password.",
            });
        }

        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, {
            expiresIn: "7d",
        });

        const isProd = process.env.NODE_ENV === "production";

        res.cookie("authToken", token, {
            httpOnly: true,
            secure: isProd,
            sameSite: isProd ? "none" : "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });

        return res.status(200).json({
            message: "Login successful!",
        });
    } catch (error) {
        return res.status(500).json({ message: error.message || "Login failed" });
    }
};

export const logoutUser = async (req, res) => {
    const isProd = process.env.NODE_ENV === "production";

    res.clearCookie("authToken", {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? "none" : "lax",
    });

    return res.status(200).json({
        message: "Logout successful",
    });
};

export const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.userId).select("-password");

        if (!user) {
            return res.status(404).json({
                message: "User not found",
            });
        }

        return res.status(200).json({
            message: "User fetched successfully",
            user,
        });
    } catch (error) {
        return res.status(500).json({ message: error.message || "Failed to fetch user" });
    }
};

export const updateProfile = async (req, res) => {
    try {
        const { name } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({ message: "Name is required." });
        }

        const user = await User.findByIdAndUpdate(
            req.userId,
            { name: name.trim() },
            { new: true }
        ).select("-password");

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        return res.status(200).json({
            message: "Profile updated successfully",
            user,
        });
    } catch (error) {
        return res.status(500).json({ message: error.message || "Failed to update profile" });
    }
};
