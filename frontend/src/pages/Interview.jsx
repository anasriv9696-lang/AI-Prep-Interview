import { useState } from "react";
import { FaBriefcase, FaFileUpload, FaUserTie } from "react-icons/fa";
import axios from "axios"
import API_URL from "../config/api";
import { useNavigate } from "react-router-dom";
import Startinterview from "./Startinterview";
function Interview() {
    const navigate = useNavigate();
    const [role, setRole] = useState("")
    const [experience, setExperience] = useState("")
    const [mode, setMode] = useState("Technical")
    const [resumefile, setResumefile] = useState(null)
    const [loading, setLoading] = useState(false)
    const [projects, setProjects] = useState([])
    const [skills, setSkills] = useState([])
    const [resumeText, setResumeText] = useState("")
    const [analysisdone, setAnalysisdone] = useState(false)
    const [analyzing, setAnalyzing] = useState(false)

    const handleUploadResume= async () => {
        if(!resumefile || analyzing) return;
        setAnalyzing(true)

        const formdata= new FormData()
        formdata.append("resume",resumefile)

        try {
            const result= await axios.post(API_URL+"/interview/resume", formdata, {withCredentials:true, })
            console.log(result.data)
            setRole(result.data.role || "");
            setExperience(result.data.experience || "")
            setProjects(result.data.projects|| [])
            setSkills(result.data.skills|| [])
            setResumeText(result.data.resumeText|| "")
            setAnalysisdone(true)
            setAnalyzing(false)
        } catch (error) {
            console.log(error)
        }
        
    }


    const handleStart= async () => {
        setLoading(true)
        try {
            const result=await axios.post(API_URL+ "/interview/generate-questions", {role,experience,mode,resumeText,projects,skills},{withCredentials:true})
            console.log(result.data)
            setLoading(false)
            navigate("/Startinterview.jsx");
            onStart(result.data)
        } catch (error) {
            console.log(error)
            setLoading(false)
        }
    }
    return (
        <div>
            <h1>AI Mock Interview</h1>
            <p>Practice your interview with PrepAI.</p>

            <div className="interview-window">
                <div className="interview-setup">
                    <h2>Interview Setup</h2>

                    <div>
                        <FaUserTie/>
                        <input type="text" placeholder="Enter role" onChange={(e)=>{ setRole(e.target.value)}} value={role}/>
                    </div>

                    <div>
                        <FaBriefcase/>
                        <input type="text" placeholder="Experience" onChange={(e)=>{ setExperience(e.target.value)}} value={experience}/>
                       
                    </div>


                      <select value={mode} onChange={(e)=>setMode(e.target.value)} >
                            <option value="Technical">Technical Interview</option>
                            <option value="HR">HR Interview</option>
                        </select>

                        {!analysisdone && (
                            <div onClick={()=>document.getElementById("resumeUpload").click()}>
                                <FaFileUpload/>
                                <input type="file" accept="application/pdf" id="resumeUpload" onChange={(e)=>{ setResumefile(e.target.files[0])}}  />
                                <p>
                                    {resumefile ? resumefile.name : "Click to upload resume" }
                                </p>

                                {resumefile && ( <button onClick={(e)=>{e.stopPropagation(); handleUploadResume()}}>
                                              {analyzing? "Ananlyzing...":"Analyze Resume"}
                                </button>) }
                            </div>
                        ) }

                        {analysisdone && (<div><h3>Resume Analysis Result</h3>
                        
                        {projects.length>0 && (

                            <div>
                                <p>
                                     Projects:
                                </p>
                                <ul> {projects.map((p,i)=>(
                                    <li key={i}>{p}</li>
                                ))} </ul>

                            </div>
          
                        )}

                        {skills.length>0 && (

                            <div>
                                <p>
                                     skills:
                                </p>
                                <div className="skills-after-analyzing"> {skills.map((s,i)=>(
                                    <span className="skillset" key={i}>{s}</span>
                                ))} </div>

                            </div>
          
                        )}
                        
                        </div>)}

                        <button disabled={!role || !experience || loading} onClick={handleStart}> 
                            {loading? "Starting....":"Start Interview"}
                        </button>

                </div>
                 
            </div>

            
        </div>
    );
}

export default Interview;