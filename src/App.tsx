/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import * as math from 'mathjs';
import { 
  Calculator as CalcIcon, 
  History, 
  Sparkles, 
  Delete, 
  RotateCcw, 
  Mic, 
  MicOff,
  ChevronRight,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { solveMathProblem } from './services/aiService';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface HistoryItem {
  id: string;
  expression: string;
  result: string;
  timestamp: number;
  isAi?: boolean;
}

export default function App() {
  const [display, setDisplay] = useState('0');
  const [expression, setExpression] = useState('');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isAiMode, setIsAiMode] = useState(false);
  const [aiInput, setAiInput] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<{ result: string; explanation?: string; expression?: string } | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  
  const historyEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    historyEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  const handleNumber = (num: string) => {
    if (display === '0' || display === 'Error') {
      setDisplay(num);
    } else {
      setDisplay(display + num);
    }
  };

  const handleOperator = (op: string) => {
    if (display === 'Error') return;
    setExpression(expression + display + ' ' + op + ' ');
    setDisplay('0');
  };

  const handleScientific = (func: string) => {
    try {
      let val = parseFloat(display);
      let result: any;
      
      switch (func) {
        case 'sin': result = math.sin(val); break;
        case 'cos': result = math.cos(val); break;
        case 'tan': result = math.tan(val); break;
        case 'log': result = math.log10(val); break;
        case 'ln': result = math.log(val); break;
        case 'sqrt': result = math.sqrt(val); break;
        case 'square': result = Math.pow(val, 2); break;
        case 'pi': result = Math.PI; break;
        case 'e': result = Math.E; break;
        default: return;
      }
      
      const formattedResult = math.format(result, { precision: 10 });
      setDisplay(formattedResult.toString());
      addToHistory(`${func}(${val})`, formattedResult.toString());
    } catch (err) {
      setDisplay('Error');
    }
  };

  const calculate = () => {
    try {
      const fullExpression = expression + display;
      const result = math.evaluate(fullExpression);
      const formattedResult = math.format(result, { precision: 10 });
      
      addToHistory(fullExpression, formattedResult);
      setDisplay(formattedResult);
      setExpression('');
    } catch (err) {
      setDisplay('Error');
    }
  };

  const clear = () => {
    setDisplay('0');
    setExpression('');
  };

  const backspace = () => {
    if (display.length > 1) {
      setDisplay(display.slice(0, -1));
    } else {
      setDisplay('0');
    }
  };

  const addToHistory = (expr: string, res: string, isAi = false) => {
    const newItem: HistoryItem = {
      id: Math.random().toString(36).substr(2, 9),
      expression: expr,
      result: res,
      timestamp: Date.now(),
      isAi
    };
    setHistory(prev => [...prev.slice(-19), newItem]);
  };

  const handleAiSolve = async () => {
    if (!aiInput.trim()) return;
    
    setIsAiLoading(true);
    setAiResult(null);
    
    const result = await solveMathProblem(aiInput);
    
    if (result.error) {
      setAiResult({ result: 'Error', explanation: result.error });
    } else {
      setAiResult(result);
      addToHistory(aiInput, result.result, true);
    }
    
    setIsAiLoading(false);
  };

  const toggleVoice = () => {
    if (!('webkitSpeechRecognition' in window)) {
      alert('Speech recognition is not supported in this browser.');
      return;
    }

    if (isRecording) {
      setIsRecording(false);
      return;
    }

    // @ts-ignore
    const recognition = new webkitSpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => setIsRecording(true);
    recognition.onend = () => setIsRecording(false);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setAiInput(transcript);
    };

    recognition.start();
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Main Calculator Section */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          <div className="glass-panel rounded-3xl p-6 flex flex-col shadow-2xl overflow-hidden relative">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-500/20 rounded-lg">
                  <CalcIcon className="w-5 h-5 text-emerald-400" />
                </div>
                <h1 className="text-white font-semibold tracking-tight">AI SCIENTIFIC</h1>
              </div>
              <div className="flex bg-zinc-800/50 p-1 rounded-xl">
                <button 
                  onClick={() => setIsAiMode(false)}
                  className={cn(
                    "px-4 py-1.5 rounded-lg text-xs font-medium transition-all",
                    !isAiMode ? "bg-zinc-700 text-white shadow-sm" : "text-zinc-500 hover:text-zinc-300"
                  )}
                >
                  Standard
                </button>
                <button 
                  onClick={() => setIsAiMode(true)}
                  className={cn(
                    "px-4 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5",
                    isAiMode ? "bg-emerald-500 text-white shadow-sm" : "text-zinc-500 hover:text-zinc-300"
                  )}
                >
                  <Sparkles className="w-3 h-3" />
                  AI Solver
                </button>
              </div>
            </div>

            {/* Display Area */}
            <div className="bg-black/40 rounded-2xl p-6 mb-6 min-h-[160px] flex flex-col justify-end items-end border border-white/5">
              <AnimatePresence mode="wait">
                {!isAiMode ? (
                  <motion.div 
                    key="standard-display"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="w-full flex flex-col items-end"
                  >
                    <div className="text-zinc-500 text-sm font-mono mb-1 h-6 overflow-hidden text-ellipsis w-full text-right">
                      {expression}
                    </div>
                    <div className="text-white text-5xl font-mono tracking-tighter break-all text-right">
                      {display}
                    </div>
                  </motion.div>
                ) : (
                  <motion.div 
                    key="ai-display"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="w-full h-full flex flex-col"
                  >
                    <div className="flex-1 flex flex-col gap-4">
                      <div className="relative">
                        <textarea
                          value={aiInput}
                          onChange={(e) => setAiInput(e.target.value)}
                          placeholder="Ask me anything... e.g., 'What is the volume of a sphere with radius 5?'"
                          className="w-full bg-transparent border-none focus:ring-0 text-zinc-300 placeholder:text-zinc-600 resize-none h-24 text-lg font-medium"
                        />
                        <button 
                          onClick={toggleVoice}
                          className={cn(
                            "absolute bottom-0 right-0 p-2 rounded-full transition-all",
                            isRecording ? "bg-rose-500 text-white animate-pulse" : "bg-zinc-800 text-zinc-400 hover:text-white"
                          )}
                        >
                          {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                        </button>
                      </div>
                      
                      {aiResult && (
                        <motion.div 
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4"
                        >
                          <div className="flex items-center gap-2 mb-2">
                            <Info className="w-4 h-4 text-emerald-400" />
                            <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest">AI Result</span>
                          </div>
                          <div className="text-white text-2xl font-mono mb-1">{aiResult.result}</div>
                          {aiResult.explanation && (
                            <div className="text-zinc-400 text-xs leading-relaxed italic">
                              {aiResult.explanation}
                            </div>
                          )}
                        </motion.div>
                      )}
                    </div>
                    
                    <button 
                      onClick={handleAiSolve}
                      disabled={isAiLoading || !aiInput.trim()}
                      className="mt-4 w-full bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-600 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2"
                    >
                      {isAiLoading ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          Solve with AI
                        </>
                      )}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Keypad */}
            {!isAiMode && (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
                {/* Scientific Row (Hidden on small mobile) */}
                <button onClick={() => handleScientific('sin')} className="calc-btn calc-btn-sci hidden sm:flex">sin</button>
                <button onClick={() => handleScientific('cos')} className="calc-btn calc-btn-sci hidden sm:flex">cos</button>
                <button onClick={() => handleScientific('tan')} className="calc-btn calc-btn-sci hidden sm:flex">tan</button>
                <button onClick={() => handleScientific('sqrt')} className="calc-btn calc-btn-sci hidden sm:flex">√</button>
                <button onClick={() => handleScientific('log')} className="calc-btn calc-btn-sci hidden sm:flex">log</button>

                {/* Main Keys */}
                <button onClick={clear} className="calc-btn calc-btn-clear">AC</button>
                <button onClick={backspace} className="calc-btn calc-btn-op"><Delete className="w-4 h-4" /></button>
                <button onClick={() => handleOperator('%')} className="calc-btn calc-btn-op">%</button>
                <button onClick={() => handleOperator('/')} className="calc-btn calc-btn-op">÷</button>
                <button onClick={() => handleScientific('pi')} className="calc-btn calc-btn-sci sm:hidden">π</button>

                <button onClick={() => handleNumber('7')} className="calc-btn calc-btn-num">7</button>
                <button onClick={() => handleNumber('8')} className="calc-btn calc-btn-num">8</button>
                <button onClick={() => handleNumber('9')} className="calc-btn calc-btn-num">9</button>
                <button onClick={() => handleOperator('*')} className="calc-btn calc-btn-op">×</button>
                <button onClick={() => handleScientific('e')} className="calc-btn calc-btn-sci sm:hidden">e</button>

                <button onClick={() => handleNumber('4')} className="calc-btn calc-btn-num">4</button>
                <button onClick={() => handleNumber('5')} className="calc-btn calc-btn-num">5</button>
                <button onClick={() => handleNumber('6')} className="calc-btn calc-btn-num">6</button>
                <button onClick={() => handleOperator('-')} className="calc-btn calc-btn-op">−</button>
                <button onClick={() => handleScientific('square')} className="calc-btn calc-btn-sci sm:hidden">x²</button>

                <button onClick={() => handleNumber('1')} className="calc-btn calc-btn-num">1</button>
                <button onClick={() => handleNumber('2')} className="calc-btn calc-btn-num">2</button>
                <button onClick={() => handleNumber('3')} className="calc-btn calc-btn-num">3</button>
                <button onClick={() => handleOperator('+')} className="calc-btn calc-btn-op">+</button>
                <button onClick={() => handleScientific('ln')} className="calc-btn calc-btn-sci sm:hidden">ln</button>

                <button onClick={() => handleNumber('0')} className="calc-btn calc-btn-num col-span-1 sm:col-span-1">0</button>
                <button onClick={() => handleNumber('.')} className="calc-btn calc-btn-num">.</button>
                <button onClick={calculate} className="calc-btn calc-btn-equal col-span-2 sm:col-span-2">=</button>
                <button onClick={() => handleScientific('pi')} className="calc-btn calc-btn-sci hidden sm:flex">π</button>
              </div>
            )}
          </div>
        </div>

        {/* History Sidebar */}
        <div className="lg:col-span-4 flex flex-col h-full max-h-[600px] lg:max-h-none">
          <div className="glass-panel rounded-3xl p-6 flex flex-col h-full shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-zinc-500" />
                <h2 className="text-zinc-400 text-xs font-bold uppercase tracking-widest">History</h2>
              </div>
              <button 
                onClick={() => setHistory([])}
                className="text-zinc-600 hover:text-zinc-400 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto pr-2 space-y-4">
              {history.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-zinc-700 text-center px-4">
                  <div className="w-12 h-12 rounded-full bg-zinc-900 flex items-center justify-center mb-3">
                    <History className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-medium">No history yet</p>
                  <p className="text-xs opacity-50">Calculations will appear here</p>
                </div>
              ) : (
                history.map((item) => (
                  <motion.div 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    key={item.id} 
                    className="group"
                  >
                    <div className="flex flex-col items-end">
                      <div className="flex items-center gap-1.5 mb-1">
                        {item.isAi && <Sparkles className="w-3 h-3 text-emerald-500" />}
                        <span className="text-zinc-500 text-[10px] font-mono truncate max-w-[180px]">
                          {item.expression}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <ChevronRight className="w-3 h-3 text-zinc-700 group-hover:text-emerald-500 transition-colors" />
                        <span className="text-white font-mono text-lg font-medium">
                          {item.result}
                        </span>
                      </div>
                    </div>
                    <div className="h-px bg-zinc-800/50 mt-4 w-full" />
                  </motion.div>
                ))
              )}
              <div ref={historyEndRef} />
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
