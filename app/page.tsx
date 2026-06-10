"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { sensorFormats, conversionTargets, sampleData } from "@/lib/data";

type InputFormat = keyof typeof sensorFormats;
type OutputFormat = (typeof conversionTargets)[number]["id"];

export default function SensorConverterPage() {
  const [inputFormat, setInputFormat] = useState<InputFormat>("rosbag");
  const [outputFormat, setOutputFormat] = useState<OutputFormat>("json");
  const [rawInput, setRawInput] = useState("");
  const [parsedPreview, setParsedPreview] = useState<Record<string, unknown>[] | null>(null);
  const [convertedOutput, setConvertedOutput] = useState("");
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      setRawInput(text);
      parseAndPreview(text, inputFormat);
    };
    reader.readAsText(file);
  }, [inputFormat]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      setRawInput(text);
      parseAndPreview(text, inputFormat);
    };
    reader.readAsText(file);
  }, [inputFormat]);

  const parseAndPreview = useCallback((text: string, fmt: InputFormat) => {
    const formatDef = sensorFormats[fmt];
    const lines = text.split("\n").filter(l => l.trim());
    const errors: string[] = [];
    const records: Record<string, unknown>[] = [];

    for (let i = 0; i < Math.min(lines.length, 50); i++) {
      const line = lines[i];
      try {
        const parsed = formatDef.parseLine(line);
        if (parsed) records.push(parsed);
      } catch {
        errors.push(`Line ${i + 1}: malformed`);
      }
    }

    if (errors.length > 0) {
      setValidationErrors(errors.slice(0, 5));
    } else {
      setValidationErrors([]);
    }
    setParsedPreview(records);
  }, []);

  useEffect(() => {
    if (rawInput) {
      parseAndPreview(rawInput, inputFormat);
    }
  }, [inputFormat, rawInput, parseAndPreview]);

  const handleConvert = useCallback(() => {
    if (!parsedPreview || parsedPreview.length === 0) {
      setConvertedOutput("No valid data to convert.");
      return;
    }

    const formatDef = conversionTargets.find(t => t.id === outputFormat);
    if (!formatDef) return;

    const output = formatDef.convert(parsedPreview);
    setConvertedOutput(output);
  }, [parsedPreview, outputFormat]);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(convertedOutput).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [convertedOutput]);

  const loadSample = useCallback(() => {
    const sample = sampleData[inputFormat];
    setRawInput(sample);
    parseAndPreview(sample, inputFormat);
  }, [inputFormat, parseAndPreview]);

  const resetAll = useCallback(() => {
    setRawInput("");
    setParsedPreview(null);
    setConvertedOutput("");
    setValidationErrors([]);
    setCopied(false);
  }, []);

  return (
    <div className="min-h-screen bg-gray-1050 text-gray-100 font-mono">
      {/* tight header */}
      <header className="border-b border-gray-800 px-6 py-4 flex items-center gap-3">
        <div className="w-8 h-8 rounded bg-emerald-600 flex items-center justify-center text-xs font-bold">
          RS
        </div>
        <div>
          <h1 className="text-lg font-semibold tracking-tight">RoboSensor Converter</h1>
          <p className="text-xs text-gray-400">
            Drag-and-drop raw sensor logs — convert to ML-ready formats
          </p>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        {/* format selectors */}
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs uppercase tracking-wider text-gray-500 mb-1">Input Format</label>
            <select
              value={inputFormat}
              onChange={(e) => setInputFormat(e.target.value as InputFormat)}
              className="w-full bg-gray-900 border border-gray-700 rounded px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
            >
              {Object.keys(sensorFormats).map((key) => (
                <option key={key} value={key}>
                  {sensorFormats[key as InputFormat].label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs uppercase tracking-wider text-gray-500 mb-1">Output Format</label>
            <select
              value={outputFormat}
              onChange={(e) => setOutputFormat(e.target.value as OutputFormat)}
              className="w-full bg-gray-900 border border-gray-700 rounded px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
            >
              {conversionTargets.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end gap-2">
            <button
              onClick={loadSample}
              className="px-3 py-2 text-xs bg-gray-800 hover:bg-gray-700 rounded border border-gray-700 transition"
            >
              Load Sample
            </button>
            <button
              onClick={resetAll}
              className="px-3 py-2 text-xs bg-gray-800 hover:bg-gray-700 rounded border border-gray-700 transition"
            >
              Reset
            </button>
          </div>
        </div>

        {/* drag-and-drop zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleFileDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
            dragOver ? "border-emerald-500 bg-emerald-500/10" : "border-gray-700 hover:border-gray-500"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.csv,.bag,.log"
            onChange={handleFileSelect}
            className="hidden"
          />
          <div className="text-gray-400 text-sm">
            <span className="block text-lg mb-1">📁</span>
            <span>Drop a sensor log file here, or click to browse</span>
          </div>
        </div>

        {/* validation errors */}
        {validationErrors.length > 0 && (
          <div className="bg-red-900/30 border border-red-800 rounded p-3 text-xs text-red-300">
            <strong className="block mb-1">Validation issues (first 5):</strong>
            {validationErrors.map((err, i) => (
              <div key={i}>{err}</div>
            ))}
          </div>
        )}

        {/* preview pane */}
        {parsedPreview && parsedPreview.length > 0 && (
          <div>
            <h2 className="text-xs uppercase tracking-wider text-gray-500 mb-2">
              Preview ({parsedPreview.length} records)
            </h2>
            <div className="bg-gray-900 border border-gray-800 rounded p-3 max-h-48 overflow-auto text-xs">
              <pre>{JSON.stringify(parsedPreview.slice(0, 10), null, 2)}</pre>
              {parsedPreview.length > 10 && (
                <div className="text-gray-500 mt-2">... and {parsedPreview.length - 10} more</div>
              )}
            </div>
          </div>
        )}

        {/* convert button */}
        <button
          onClick={handleConvert}
          disabled={!parsedPreview || parsedPreview.length === 0}
          className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-700 disabled:text-gray-500 rounded font-semibold text-sm transition"
        >
          Convert to {conversionTargets.find(t => t.id === outputFormat)?.label ?? outputFormat}
        </button>

        {/* output */}
        {convertedOutput && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xs uppercase tracking-wider text-gray-500">Output</h2>
              <button
                onClick={handleCopy}
                className="flex items-center gap-1 px-2 py-1 text-xs bg-gray-800 hover:bg-gray-700 rounded border border-gray-700 transition"
              >
                {copied ? "✅ Copied" : "📋 Copy"}
              </button>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded p-3 max-h-64 overflow-auto text-xs">
              <pre>{convertedOutput}</pre>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
