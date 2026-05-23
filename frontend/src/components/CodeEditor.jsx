import React, { useState, useEffect } from 'react';
import Editor, { loader } from '@monaco-editor/react';

// Configure Monaco Editor loader to use cdnjs for maximum speed and global reliability
loader.config({
  paths: {
    vs: 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.48.0/min/vs'
  }
});

// Boilerplate templates for each language - Structured for standard Competitive Programming (stdin/stdout)
const BOILERPLATE_TEMPLATES = {
  python: `import sys

def solve():
    # Read all tokens from standard input (stdin)
    input_data = sys.stdin.read().split()
    if not input_data:
        return
    
    # Write your competitive programming logic here
    # Example:
    # print("Hello World")

if __name__ == '__main__':
    solve()
`,
  cpp: `#include <iostream>
#include <vector>
#include <string>
#include <algorithm>

using namespace std;

void solve() {
    // Write your competitive programming logic here
    // Example:
    // int n;
    // if (cin >> n) {
    //     cout << n << "\\n";
    // }
}

int main() {
    // Optimise standard I/O operations for speed
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    
    solve();
    
    return 0;
}
`,
  java: `import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws IOException {
        // Fast I/O using BufferedReader and StringTokenizer
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        StringTokenizer st = null;
        
        // Write your competitive programming logic here
        String line = br.readLine();
        if (line != null) {
            System.out.println(line);
        }
    }
}
`,
  javascript: `const fs = require('fs');

function solve() {
    // Read all inputs from standard input
    const input = fs.readFileSync('/dev/stdin', 'utf-8').trim().split(/\\s+/);
    if (input.length === 0 || input[0] === '') return;
    
    // Write your competitive programming logic here
    // Example:
    // console.log(input[0]);
}

solve();
`
};

const CodeEditor = ({ code, language, onChange, onLanguageChange, onReset, isDsa = false, codeSnippets = null }) => {
  const [fontSize, setFontSize] = useState(14);

  // Sync boilerplate code if code is empty on load/switch
  useEffect(() => {
    if (!code) {
      if (isDsa && codeSnippets) {
        const snippet = (language === 'python' ? (codeSnippets.python3 || codeSnippets.python) : codeSnippets[language]) || '';
        onChange(snippet);
      } else {
        onChange(BOILERPLATE_TEMPLATES[language] || '');
      }
    }
  }, [language, code, isDsa, codeSnippets]);

  const handleResetCode = () => {
    if (window.confirm('Reset code to default template? This will discard your current progress.')) {
      if (onReset) {
        onReset();
      } else {
        if (isDsa && codeSnippets) {
          const snippet = (language === 'python' ? (codeSnippets.python3 || codeSnippets.python) : codeSnippets[language]) || '';
          onChange(snippet);
        } else {
          onChange(BOILERPLATE_TEMPLATES[language]);
        }
      }
    }
  };

  const handleEditorChange = (value) => {
    onChange(value);
  };

  return (
    <div className="flex flex-col h-full bg-surface border border-outline-variant rounded-lg overflow-hidden">
      {/* Editor Control Panel Bar */}
      <div className="h-12 flex items-center justify-between px-4 bg-surface-container border-b border-outline-variant shrink-0">
        <div className="flex items-center gap-4">
          <select 
            value={language}
            onChange={(e) => onLanguageChange(e.target.value)}
            className="bg-background text-on-surface border border-outline-variant text-xs font-bold font-mono px-3 py-1.5 rounded focus:outline-none focus:border-primary cursor-pointer uppercase"
          >
            <option value="python">Python 3</option>
            <option value="cpp">C++ (GCC)</option>
            <option value="java">Java (JDK)</option>
            <option value="javascript">NodeJS (JS)</option>
          </select>

          <button 
            onClick={handleResetCode}
            className="p-2 text-on-surface-variant hover:text-hard hover:bg-hard/5 rounded hover:border hover:border-hard/20 premium-transition"
            title="Reset code template"
          >
            <span className="material-symbols-outlined text-lg leading-none">refresh</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {/* Zoom controls */}
          <button 
            onClick={() => setFontSize(prev => Math.max(12, prev - 1))}
            className="p-1.5 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high rounded premium-transition font-mono text-xs font-bold"
            title="Decrease font size"
          >
            A-
          </button>
          <span className="font-mono text-xs font-bold bg-background px-2 py-1 rounded text-on-surface-variant select-none">
            {fontSize}px
          </span>
          <button 
            onClick={() => setFontSize(prev => Math.min(22, prev + 1))}
            className="p-1.5 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high rounded premium-transition font-mono text-xs font-bold"
            title="Increase font size"
          >
            A+
          </button>
        </div>
      </div>

      {/* Actual Monaco Editor Workspace Container */}
      <div className="flex-1 overflow-hidden relative">
        <Editor
          height="100%"
          language={language === 'python' ? 'python' : language === 'cpp' ? 'cpp' : language === 'java' ? 'java' : 'javascript'}
          value={code}
          onChange={handleEditorChange}
          theme="vs-dark"
          options={{
            fontSize: fontSize,
            fontFamily: "'JetBrains Mono', 'Fira Code', ui-monospace, monospace",
            minimap: { enabled: false },
            scrollbar: {
              vertical: 'visible',
              horizontal: 'visible',
              verticalScrollbarSize: 6,
              horizontalScrollbarSize: 6
            },
            tabSize: 4,
            cursorBlinking: 'smooth',
            cursorSmoothCaretAnimation: 'on',
            lineNumbersMinChars: 3,
            padding: { top: 12, bottom: 12 }
          }}
          loading={
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-surface text-on-surface">
              <span className="material-symbols-outlined spinner-animate text-primary text-3xl mb-3">sync</span>
              <p className="font-mono text-xs tracking-widest text-on-surface-variant">LOADING WORKSPACE...</p>
            </div>
          }
        />
      </div>
    </div>
  );
};

export default CodeEditor;
