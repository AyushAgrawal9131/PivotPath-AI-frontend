import React, { useState, useEffect } from 'react';
import axios from 'axios';
import ReactMarkdown from 'react-markdown';
import { CheckCircle, XCircle, MessageCircle, ArrowLeft, Send, Sparkles } from 'lucide-react';

const API_BASE = "http://localhost:9096/api/coach";

function App() {
  const [jd, setJd] = useState("");
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState("input"); 
  const [data, setData] = useState(null);
  const [chatHistory, setChatHistory] = useState([]);
  const [userInput, setUserInput] = useState("");
  const [chatId, setChatId] = useState("");

  // Restore analysis if user refreshes
  useEffect(() => {
    const savedData = localStorage.getItem("lastAnalysis");

    if (savedData) {
        setData(JSON.parse(savedData));
        setView("results");
    }
}, []);

const sendMessageToServer = async (internalMessage, displayMessage, idToUse) => {
  // Safety check: ensure we have a valid chatId
  if (!idToUse) {
    console.error("No chatId provided to sendMessageToServer");
    return;
  }
  
  setLoading(true);
  
  // UI: Only show the "pretty" message in the chat bubbles
  setChatHistory([{ role: 'user', text: displayMessage }]);

  try {
    // BACKEND: Send the full instructional command to the AI
    const res = await axios.post(`${API_BASE}/chat?chatId=${idToUse}&message=${encodeURIComponent(internalMessage)}`);
    setChatHistory(prev => [...prev, { role: 'assistant', text: res.data }]);
  } catch (err) {
    setChatHistory(prev => [...prev, { role: 'assistant', text: "AI Connection Error." }]);
  } finally {
    setLoading(false);
  }
};

  const handleAnalyze = async () => {
    if (!jd) return alert("Please paste a Job Description!");
    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE}/analyze-gap`, jd, {
        headers: { 'Content-Type': 'text/plain' }
      });
      setData(res.data);
      localStorage.setItem("lastAnalysis", JSON.stringify(res.data));
      setView("results");
    } catch (err) {
      alert("Analysis failed. Verify Backend is on port 9096.");
    } finally {
      setLoading(false);
    }
  };

const startDeepDive = (skill) => {
  const newId = `dive_${skill}_${Date.now()}`; 
  setChatId(newId); 
  setView("chat");
  
  const internal = `I want to deep dive into ${skill}. Explain why it's mandatory and recommend a course with a clickable link.`;
  const display = `Deep Dive: ${skill}`; // User sees only this
  
  sendMessageToServer(internal, display, newId);
};

const startQuiz = (skill) => {
  const newId = `quiz_${skill}_${Date.now()}`;
  setChatId(newId);
  setView("chat");
  
  const internal = `Matched skill: ${skill}. I want to take a Mastery Quiz. Start with Question 1.`;
  const display = `Matched Skill: ${skill}`; // User sees only this
  
  sendMessageToServer(internal, display, newId);
};

  const handleManualSend = () => {
    if (!userInput.trim()) return;
    if (!chatId) {
      console.error("No active chatId for manual send");
      return;
    }
    const msg = userInput;
    setUserInput("");
    setChatHistory(prev => [...prev, { role: 'user', text: msg }]);
    sendMessageToServer(msg, msg, chatId);
  };

  // --- VIEW: INPUT ---
  if (view === "input") return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full bg-white rounded-2xl shadow-xl p-8 border border-slate-100">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="text-blue-600" />
          <h1 className="text-2xl font-bold text-slate-800">PivotPath AI</h1>
        </div>
        <p className="text-slate-500 mb-6">Paste the job requirements to see your personalized career roadmap.</p>
        <textarea 
          className="w-full p-4 border border-slate-200 rounded-xl mb-4 focus:ring-2 focus:ring-blue-500 outline-none transition-all" 
          rows="10" 
          value={jd} 
          onChange={(e) => setJd(e.target.value)} 
          placeholder="Paste Job Description here..." 
        />
        <button onClick={handleAnalyze} disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-blue-200">
          {loading ? "Analyzing Profile..." : "Analyze Skill Gaps"}
        </button>
      </div>
    </div>
  );

  // --- VIEW: DASHBOARD ---
  if (view === "results") return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-12">
      <div className="max-w-4xl mx-auto">
        <button onClick={() => { setView("input"); localStorage.removeItem("lastAnalysis"); }} className="flex items-center text-slate-500 hover:text-blue-600 mb-8 transition-colors">
          <ArrowLeft size={20} className="mr-2"/> New Analysis
        </button>
        
        <div className="bg-white rounded-3xl shadow-sm p-8 mb-8 border border-slate-100">
            <div className="flex flex-col items-center mb-6">
              <span className="text-5xl font-black text-blue-600">{data.matchPercentage}%</span>
              <span className="text-slate-400 uppercase text-xs font-bold tracking-widest mt-2">Overall Compatibility</span>
            </div>
            <p className="text-center text-slate-700 leading-relaxed text-lg italic px-4">"{data.overallFeedBack}"</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-green-100">
            <h3 className="font-bold flex items-center text-green-700 mb-4 text-lg">
              <CheckCircle className="mr-2" size={20}/> Matched Skills
            </h3>
            <div className="flex flex-wrap gap-2">
              {data.matchedSkills.map(s => (
                <button key={s} onClick={() => startQuiz(s)} className="group px-4 py-2 bg-green-50 text-green-700 rounded-xl hover:bg-green-600 hover:text-white transition-all border border-green-100">
                  {s} <span className="ml-2 opacity-0 group-hover:opacity-100 transition-opacity">Quiz →</span>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-red-100">
            <h3 className="font-bold flex items-center text-red-700 mb-4 text-lg">
              <XCircle className="mr-2" size={20}/> Missing Skills
            </h3>
            <div className="flex flex-wrap gap-2">
              {data.missingSkills.map(s => (
                <button key={s} onClick={() => startDeepDive(s)} className="group px-4 py-2 bg-red-50 text-red-700 rounded-xl hover:bg-red-600 hover:text-white transition-all border border-red-100">
                  {s} <span className="ml-2 opacity-0 group-hover:opacity-100 transition-opacity">Learn →</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // --- VIEW: CHAT ---
  // --- VIEW: CHAT ---
return (
  <div className="min-h-screen bg-slate-100 flex flex-col items-center p-4 md:p-8">
    <div className="w-full max-w-3xl flex-1 bg-white shadow-xl rounded-3xl flex flex-col overflow-hidden border border-slate-200">
      <div className="bg-white border-b p-5 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
            <MessageCircle className="text-white" size={20} />
          </div>
          <div>
            <h2 className="font-bold text-slate-800">AI Career Coach</h2>
            <span className="text-xs text-green-500 flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span> Online
            </span>
          </div>
        </div>
        <button onClick={() => setView("results")} className="px-4 py-2 text-slate-500 hover:bg-slate-50 rounded-xl transition-colors">Dashboard</button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50">
        {chatHistory.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] p-4 rounded-2xl shadow-sm whitespace-pre-wrap ${
              msg.role === 'user' 
              ? 'bg-blue-600 text-white rounded-br-none' 
              : 'bg-white text-slate-800 rounded-bl-none border border-slate-100'
            }`}>
              <ReactMarkdown 
                components={{
                  a: ({node, ...props}) => (
                    <a {...props} target="_blank" rel="noopener noreferrer" 
                       className={`font-bold underline ${msg.role === 'user' ? 'text-blue-100' : 'text-blue-600'}`} />
                  ),
                  // This ensures paragraphs in the quiz don't have massive gaps but stay on new lines
                  p: ({node, ...props}) => <p {...props} className="mb-2 last:mb-0" />
                }}
              >
                {msg.text}
              </ReactMarkdown>
            </div>
          </div>
        ))}
        {loading && <div className="text-slate-400 italic flex items-center gap-2"><div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce"></div> Coach is thinking...</div>}
      </div>

      <div className="p-4 bg-white border-t flex gap-3">
        <input 
          className="flex-1 p-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 transition-all" 
          placeholder="Type your answer (e.g. A, B, C)..." 
          value={userInput} 
          onChange={e => setUserInput(e.target.value)} 
          onKeyPress={e => e.key === 'Enter' && handleManualSend()} 
        />
        <button onClick={handleManualSend} className="bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-2xl transition-all shadow-md shadow-blue-100">
          <Send size={20} />
        </button>
      </div>
    </div>
  </div>
);
}

export default App;