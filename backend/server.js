import "dotenv/config";
import connectDB from "./src/config/db.js";
import app from "./app.js";

const startServer = async () => {
    try {
        await connectDB();

        const port = process.env.PORT || 5000;
        app.listen(port, () => {
            console.log(`Server running at ${port}`);
        });
    } catch (err) {
        console.error("Failed to start server:", err.message);
        process.exit(1);
    }
};

startServer();
