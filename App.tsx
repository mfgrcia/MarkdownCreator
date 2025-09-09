import React, { useState, useRef, useCallback, useMemo } from 'react';
import { marked } from 'marked';
import { formatText } from './services/geminiService';
import { SparklesIcon, CopyIcon, DownloadIcon, UploadIcon, FileMdIcon, CheckIcon, TrashIcon, ClipboardIcon } from './components/icons';
import Loader from './components/Loader';

const App: React.FC = () => {
  const [inputText, setInputText] = useState<string>('');
  const [formattedText, setFormattedText] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'markdown' | 'preview'>('markdown');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const textToPreview = formattedText || inputText;
  const renderedHtml = useMemo(() => {
    if (!textToPreview) return '';
    return marked(textToPreview, { gfm: true, breaks: true });
  }, [textToPreview]);

  const handleFormat = useCallback(async () => {
    if (!inputText.trim() || isLoading) return;

    setIsLoading(true);
    setFormattedText('');
    setStatusMessage('Formatting your text...');
    setActiveTab('markdown');
    try {
      const result = await formatText(inputText);
      setFormattedText(result);
      setStatusMessage('Formatting successful!');
    } catch (error) {
      console.error('Formatting error:', error);
      setStatusMessage('An error occurred during formatting. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [inputText, isLoading]);

  const handleCopy = useCallback(() => {
    if (!formattedText) return;
    navigator.clipboard.writeText(formattedText).then(() => {
        setIsCopied(true);
        setStatusMessage('Copied to clipboard!');
        setTimeout(() => setIsCopied(false), 2000);
    });
  }, [formattedText]);
  
  const downloadFile = (filename: string, content: string) => {
      const blob = new Blob([content], { type: 'text/markdown;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
  };

  const handleDownload = useCallback(() => {
    if (!formattedText) return;
    downloadFile('formatted-text.md', formattedText);
    setStatusMessage('Download started!');
  }, [formattedText]);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setIsLoading(true);
    setStatusMessage(`Processing ${files.length} file(s)...`);

    const formatPromises = Array.from(files).map(file => {
      return new Promise<void>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = async (e) => {
          try {
            const text = e.target?.result as string;
            if (text) {
              const formattedContent = await formatText(text);
              downloadFile(file.name.replace(/\.[^/.]+$/, "") + ".md", formattedContent);
            }
            resolve();
          } catch (error) {
            console.error(`Error formatting file ${file.name}:`, error);
            reject(new Error(`Failed to format ${file.name}`));
          }
        };
        reader.onerror = (error) => reject(error);
        reader.readAsText(file);
      });
    });

    try {
      await Promise.all(formatPromises);
      setStatusMessage(`${files.length} file(s) formatted and downloaded successfully!`);
    } catch (error) {
       setStatusMessage(`An error occurred during batch processing. Some files may not have been processed.`);
    } finally {
      setIsLoading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const triggerFileUpload = () => {
    fileInputRef.current?.click();
  };

  const handlePaste = useCallback(async () => {
    if (isLoading) return;
    try {
      const text = await navigator.clipboard.readText();
      setInputText(text);
      setStatusMessage('Pasted from clipboard!');
    } catch (err) {
      console.error('Failed to read clipboard contents: ', err);
      setStatusMessage('Failed to paste from clipboard. Please check permissions.');
    }
  }, [isLoading]);

  const handleClear = useCallback(() => {
    setInputText('');
    setFormattedText('');
    setStatusMessage('');
  }, []);


  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 font-sans p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-blue-500">
            AI Markdown Formatter
          </h1>
          <p className="mt-2 text-lg text-gray-400">
            Paste your raw text or upload markdown files to format them instantly with AI.
          </p>
        </header>

        <main>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Input Panel */}
            <div className="flex flex-col space-y-4">
               <div className="flex justify-between items-center">
                <h2 className="text-xl font-semibold text-gray-300 flex items-center">
                  <span className="text-teal-400 mr-2">1.</span> Paste Your Text
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handlePaste}
                    disabled={isLoading}
                    className="flex items-center gap-1.5 text-sm bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-500 disabled:cursor-not-allowed text-gray-300 font-semibold py-1.5 px-3 rounded-md transition-colors duration-200"
                    title="Paste from clipboard"
                  >
                    <ClipboardIcon />
                    <span>Paste</span>
                  </button>
                  <button
                    onClick={handleClear}
                    disabled={isLoading || !inputText}
                    className="flex items-center gap-1.5 text-sm bg-gray-700 hover:bg-red-600/50 disabled:bg-gray-800 disabled:text-gray-500 disabled:cursor-not-allowed text-gray-300 font-semibold py-1.5 px-3 rounded-md transition-colors duration-200"
                    title="Clear text"
                  >
                    <TrashIcon />
                    <span>Clear</span>
                  </button>
                </div>
              </div>
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Paste your unformatted text here..."
                className="w-full h-96 flex-grow bg-gray-800 border-2 border-gray-700 rounded-lg p-4 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-colors duration-200 resize-none text-gray-200"
                disabled={isLoading}
                aria-label="Input Text Area"
              />
              <button
                onClick={handleFormat}
                disabled={isLoading || !inputText.trim()}
                className="w-full flex justify-center items-center gap-2 bg-teal-600 hover:bg-teal-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-105 disabled:scale-100"
              >
                {isLoading && !statusMessage.includes('Processing') ? <Loader /> : <SparklesIcon />}
                <span>Format Text</span>
              </button>
            </div>

            {/* Output Panel */}
            <div className="flex flex-col">
              <h2 className="text-xl font-semibold text-gray-300 flex items-center mb-4"><span className="text-blue-400 mr-2">2.</span> Get Formatted Output</h2>
              <div className="flex flex-col bg-gray-800 border-2 border-gray-700 rounded-lg">
                <div className="flex border-b border-gray-700 px-2">
                    <button
                        onClick={() => setActiveTab('markdown')}
                        className={`py-2 px-4 text-sm font-medium border-b-2 transition-colors duration-200 ${ activeTab === 'markdown' ? 'border-teal-400 text-teal-400' : 'border-transparent text-gray-500 hover:border-gray-500 hover:text-gray-300' }`}
                        aria-pressed={activeTab === 'markdown'}
                    >
                        Markdown
                    </button>
                    <button
                        onClick={() => setActiveTab('preview')}
                        className={`py-2 px-4 text-sm font-medium border-b-2 transition-colors duration-200 ${ activeTab === 'preview' ? 'border-blue-400 text-blue-400' : 'border-transparent text-gray-500 hover:border-gray-500 hover:text-gray-300'}`}
                        aria-pressed={activeTab === 'preview'}
                    >
                        Preview
                    </button>
                </div>
                <div className="w-full h-96 overflow-y-auto relative">
                    {isLoading && !statusMessage.includes('Processing') ? (
                        <div className="flex items-center justify-center h-full">
                            <div className="text-center">
                                <Loader />
                                <p className="mt-2 text-gray-400">{statusMessage}</p>
                            </div>
                        </div>
                    ) : activeTab === 'markdown' ? (
                        formattedText ? (
                            <pre className="whitespace-pre-wrap text-left text-gray-200 font-mono text-sm p-4">{formattedText}</pre>
                        ) : (
                            <div className="flex items-center justify-center h-full text-gray-500">
                                Your formatted markdown will appear here...
                            </div>
                        )
                    ) : ( // Preview tab
                        textToPreview ? (
                            <div
                                className="markdown-preview p-4"
                                dangerouslySetInnerHTML={{ __html: renderedHtml }}
                            />
                        ) : (
                            <div className="flex items-center justify-center h-full text-gray-500">
                                Start typing to see a live preview...
                            </div>
                        )
                    )}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                 <button
                    onClick={handleCopy}
                    disabled={isLoading || !formattedText}
                    className="flex justify-center items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-lg transition-all duration-200"
                  >
                   {isCopied ? <CheckIcon /> : <CopyIcon />}
                    <span>{isCopied ? 'Copied!' : 'Copy Markdown'}</span>
                  </button>
                  <button
                    onClick={handleDownload}
                    disabled={isLoading || !formattedText}
                    className="flex justify-center items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-lg transition-all duration-200"
                  >
                    <DownloadIcon />
                    <span>Download .md</span>
                  </button>
              </div>
            </div>
          </div>
          
          <div className="mt-12 border-t-2 border-gray-700 pt-8 text-center">
             <h2 className="text-2xl font-semibold text-gray-300 mb-4 flex items-center justify-center gap-2"><FileMdIcon/> Batch Processing</h2>
             <p className="text-gray-400 mb-4">Need to format multiple files at once?</p>
             <button
                onClick={triggerFileUpload}
                disabled={isLoading}
                className="inline-flex justify-center items-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed text-white font-bold py-3 px-6 rounded-lg transition-all duration-200 transform hover:scale-105 disabled:scale-100"
              >
                {isLoading && statusMessage.includes('Processing') ? <Loader /> : <UploadIcon />}
                <span>Upload & Format .md Files</span>
            </button>
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                accept=".md, .txt"
                multiple
                disabled={isLoading}
            />
          </div>
          
          {statusMessage && (
            <div className="mt-8 text-center text-gray-400">
              <p>Status: {statusMessage}</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default App;