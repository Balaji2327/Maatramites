"use client";

import React, { useState } from "react";
import {
  XMarkIcon,
  PaperAirplaneIcon,
  MinusIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";

export default function AskMarkBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

  return (
    <>
      {/* Floating Launcher Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => {
            setIsOpen(true);
            setIsMinimized(false);
          }}
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2.5 px-4 py-2.5 bg-brand text-black font-heading font-bold text-xs rounded-md shadow-sm transition-all duration-300 cursor-pointer border border-brand/60 select-none"
          title="Ask Mark AI Assistant"
        >
          <SparklesIcon className="w-4 h-4 animate-spin-slow text-black" />
          <span>Ask Mark AI</span>
          <span className="w-2 h-2 rounded-full bg-brand animate-pulse" />
        </button>
      )}

      {/* Chat Window Container */}
      {isOpen && (
        <div
          className={`fixed bottom-5 right-5 z-50 w-[360px] sm:w-[400px] bg-white border border-black/15 rounded-xl shadow-sm overflow-hidden flex flex-col transition-all duration-300 ${
            isMinimized ? "h-14" : "h-[540px]"
          }`}
        >
          {/* Header */}
          <div className="bg-black text-white px-4 py-3 flex items-center justify-between border-b border-black">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-brand flex items-center justify-center text-black font-heading font-bold text-xs">
                M
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h4 className="font-heading font-bold text-xs text-white">Ask Mark</h4>
                  <span className="text-[10px] bg-brand text-black font-bold px-1.5 py-0.2 rounded-md">
                    AI
                  </span>
                </div>
                <p className="text-[10px] text-black/65">Student & Volunteer Assistant</p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setIsMinimized(!isMinimized)}
                className="p-1 text-black/65 hover:text-white rounded-lg transition"
                title={isMinimized ? "Expand" : "Minimize"}
              >
                <MinusIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 text-black/65 hover:text-black/65 rounded-lg transition"
                title="Close"
              >
                <XMarkIcon className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!isMinimized && (
            <>
              {/* Message List */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-black/5 text-xs">
                <p>Messaging is unavailable.</p>
              </div>

              {/* Chat Input Bar */}
              <div className="p-3 bg-white border-t border-black/15">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    disabled
                    aria-label="Message Mark"
                    placeholder="Message Mark"
                    className="flex-1 bg-black/5 border border-black/15 rounded-md px-3.5 py-2 text-xs text-black placeholder-black/65 focus:outline-none focus:border-brand focus:bg-white"
                  />
                  <button
                    type="button"
                    disabled
                    aria-label="Send message"
                    className="p-2 bg-brand hover:brightness-95 disabled:opacity-50 text-black rounded-md transition cursor-pointer"
                  >
                    <PaperAirplaneIcon className="w-4 h-4 stroke-[2]" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
