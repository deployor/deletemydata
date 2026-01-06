"use client";

import { useEffect, useMemo, useState } from "react";
import {
  FiMail,
  FiSend,
  FiAlertTriangle,
  FiRefreshCw,
  FiCheck,
  FiClock,
  FiX,
  FiChevronDown,
  FiChevronUp,
  FiSettings,
  FiList
} from "react-icons/fi";

import { BROKERS } from "@/lib/brokers/brokers";
import { generateDisposableLocalPart } from "@/lib/disposable/generate";

type SendFromMode = "own" | "disposable";

type SettingsPayload = {
  identityEmail: string;
  sendFromMode: SendFromMode;
  fromEmail: string;
  smtpHost?: string;
  smtpPort?: number;
  smtpSecure?: boolean;
  smtpUser?: string;
  smtpPass?: string;
  disposableLocalPart?: string;
};

type LogRow = {
  id: string;
  status: string | null;
  identityEmail: string;
  fromEmail: string;
  sendFromMode: string;
  subject: string;
  body: string;
  providerMessageId: string | null;
  error: string | null;
  createdAt: string | number | null;
};

export function HomeClient() {
  const [loading, setLoading] = useState(true);
  const [identityEmail, setIdentityEmail] = useState("");
  const [sendFromMode, setSendFromMode] = useState<SendFromMode>("own");
  const [fromEmail, setFromEmail] = useState("");
  const [smtpHost, setSmtpHost] = useState("");
  const [smtpPort, setSmtpPort] = useState("587");
  const [smtpUser, setSmtpUser] = useState("");
  const [smtpPass, setSmtpPass] = useState("");
  const [smtpSecure, setSmtpSecure] = useState(false);
  const [disposableLocalPart, setDisposableLocalPart] = useState("");
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [expandedLog, setExpandedLog] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/settings", { cache: "no-store" });
        const json: unknown = await res.json().catch(() => null);
        if (!cancelled && res.ok && json && typeof json === "object" && "settings" in json) {
          const s = (json as { settings: SettingsPayload | null }).settings;
          if (s) {
            setIdentityEmail(s.identityEmail ?? "");
            setSendFromMode((s.sendFromMode as SendFromMode) ?? "own");
            setFromEmail(s.fromEmail ?? "");
            setSmtpHost(s.smtpHost ?? "");
            setSmtpPort(String(s.smtpPort ?? 587));
            setSmtpUser(s.smtpUser ?? "");
            setSmtpPass(s.smtpPass ?? "");
            setSmtpSecure(Boolean(s.smtpSecure));
            setDisposableLocalPart(s.disposableLocalPart ?? "");
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const computedDisposableFrom = useMemo(() => {
    if (!disposableLocalPart) return "";
    return `${disposableLocalPart}@disposable.example`;
  }, [disposableLocalPart]);


  async function saveSettings() {
    const payload: SettingsPayload = {
      identityEmail,
      sendFromMode,
      fromEmail: sendFromMode === "own" ? fromEmail : computedDisposableFrom,
      smtpHost: sendFromMode === "own" ? smtpHost : undefined,
      smtpPort: sendFromMode === "own" ? Number(smtpPort) : undefined,
      smtpSecure: sendFromMode === "own" ? smtpSecure : undefined,
      smtpUser: sendFromMode === "own" ? smtpUser : undefined,
      smtpPass: sendFromMode === "own" ? smtpPass : undefined,
      disposableLocalPart: sendFromMode === "disposable" ? disposableLocalPart : undefined,
    };

    await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  }

  async function refreshLogs() {
    if (!identityEmail) return;
    setLogsLoading(true);
    try {
      const res = await fetch(`/api/logs?identityEmail=${encodeURIComponent(identityEmail)}`, { cache: "no-store" });
      const json: unknown = await res.json().catch(() => null);
      if (res.ok && json && typeof json === "object" && "rows" in json) {
        setLogs((json as { rows: LogRow[] }).rows ?? []);
      }
    } finally {
      setLogsLoading(false);
    }
  }

  async function onSendAll() {
    if (!identityEmail.trim()) {
      alert("Please enter your email address first.");
      return;
    }

    if (sendFromMode === "own") {
      if (!fromEmail || !smtpHost || !smtpPort || !smtpUser || !smtpPass) {
        alert("Please fill in all SMTP details.");
        return;
      }
    } else {
      if (!disposableLocalPart) {
        alert("Please generate a disposable address first.");
        return;
      }
    }

    setIsSending(true);
    await saveSettings();

    const payload = {
      identityEmail,
      sendFromMode,
      fromEmail: sendFromMode === "own" ? fromEmail : computedDisposableFrom,
      smtp: sendFromMode === "own" ? {
        host: smtpHost,
        port: Number(smtpPort),
        secure: smtpSecure,
        auth: { user: smtpUser || fromEmail, pass: smtpPass },
      } : null,
      brokers: BROKERS.map((b) => ({ id: b.id, name: b.name, to: b.contactEmail })),
    };

    try {
      const res = await fetch("/api/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json: unknown = await res.json().catch(() => null);

      if (!res.ok) {
        const msg = typeof json === "object" && json && "error" in json
          ? String((json as { error: unknown }).error)
          : "Failed to send.";
        alert(msg);
        return;
      }

      const queuedCount = typeof json === "object" && json && "queuedCount" in json
        ? Number((json as { queuedCount: unknown }).queuedCount)
        : 0;

      const workerPayload = sendFromMode === "own" ? {
        smtp: {
          host: smtpHost,
          port: Number(smtpPort),
          secure: smtpSecure,
          auth: { user: smtpUser || fromEmail, pass: smtpPass },
        },
        identityEmail,
        limit: 50
      } : {
        limit: 50
      };
      
      fetch("/api/worker/process-queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(workerPayload),
      }).catch(console.error);

      alert(`Queued ${queuedCount} emails. We\u0026apos;ll start sending them in the background.`);
      
      setTimeout(refreshLogs, 2000);
      
    } finally {
      setIsSending(false);
    }
  }

  function getStatusIcon(status: string | null) {
    switch (status) {
      case "SENT":
        return <FiCheck className="text-green-500" />;
      case "QUEUED":
        return <FiClock className="text-yellow-500" />;
      case "FAILED":
        return <FiX className="text-red-500" />;
      default:
        return <FiClock className="text-neutral-500" />;
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0a]">
        <div className="flex items-center gap-2 text-neutral-400">
          <FiRefreshCw className="animate-spin" />
          <span>Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] font-sans text-[#ededed] selection:bg-red-600/30">
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="mb-12 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-white mb-2">Data Deletion Thingy</h1>
          <p className="text-neutral-400">
            Get your info off data broker lists using GDPR rights. Thanks EU!
          </p>
        </div>

        <div className="space-y-6">
          <div className="bg-[#171717] border border-[#262626] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#262626] flex items-center gap-2 bg-[#1a1a1a]">
              <FiMail className="text-neutral-500" />
              <h2 className="font-medium text-white">Identity</h2>
            </div>
            <div className="p-6">
              <label className="block text-sm text-neutral-400 mb-2">
                Email to Remove
              </label>
              <input
                type="email"
                value={identityEmail}
                onChange={(e) => setIdentityEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-2 bg-[#0a0a0a] border border-[#262626] rounded-lg focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600 transition-colors text-white placeholder-neutral-600"
              />
              <p className="mt-2 text-sm text-neutral-500">
                This is the email we\u0026apos;ll tell them to delete from their database.
              </p>
            </div>
          </div>

          <div className="bg-[#171717] border border-[#262626] rounded-xl overflow-hidden">
             <div className="px-6 py-4 border-b border-[#262626] flex items-center gap-2 bg-[#1a1a1a]">
              <FiSettings className="text-neutral-500" />
              <h2 className="font-medium text-white">How to send</h2>
            </div>
            <div className="p-6">
              <div className="flex flex-col sm:flex-row gap-4 mb-6">
                <label className={`flex-1 relative flex cursor-pointer rounded-lg border p-4 transition-all ${sendFromMode === 'own' ? 'border-red-600 bg-red-600/5' : 'border-[#262626] hover:border-neutral-700'}`}>
                  <input
                    type="radio"
                    name="sendFromMode"
                    className="sr-only"
                    checked={sendFromMode === "own"}
                    onChange={() => setSendFromMode("own")}
                  />
                  <span className="flex flex-1">
                    <span className="flex flex-col">
                      <span className={`block text-sm font-medium ${sendFromMode === 'own' ? 'text-red-500' : 'text-neutral-300'}`}>Use my own email</span>
                      <span className="mt-1 flex items-center text-xs text-neutral-500">Via SMTP</span>
                    </span>
                  </span>
                  <div className={`h-5 w-5 rounded-full border flex items-center justify-center ${sendFromMode === 'own' ? 'border-red-600' : 'border-neutral-600'}`}>
                    {sendFromMode === 'own' && <div className="h-2.5 w-2.5 rounded-full bg-red-600" />}
                  </div>
                </label>

                <label className={`flex-1 relative flex cursor-pointer rounded-lg border p-4 transition-all ${sendFromMode === 'disposable' ? 'border-red-600 bg-red-600/5' : 'border-[#262626] hover:border-neutral-700'}`}>
                  <input
                    type="radio"
                    name="sendFromMode"
                    className="sr-only"
                    checked={sendFromMode === "disposable"}
                    onChange={() => setSendFromMode("disposable")}
                  />
                  <span className="flex flex-1">
                    <span className="flex flex-col">
                      <span className={`block text-sm font-medium ${sendFromMode === 'disposable' ? 'text-red-500' : 'text-neutral-300'}`}>Use a temp address</span>
                      <span className="mt-1 flex items-center text-xs text-neutral-500">Via Resend</span>
                    </span>
                  </span>
                   <div className={`h-5 w-5 rounded-full border flex items-center justify-center ${sendFromMode === 'disposable' ? 'border-red-600' : 'border-neutral-600'}`}>
                    {sendFromMode === 'disposable' && <div className="h-2.5 w-2.5 rounded-full bg-red-600" />}
                  </div>
                </label>
              </div>

              {sendFromMode === "own" ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm text-neutral-400 mb-1">From Email</label>
                    <input
                      value={fromEmail}
                      onChange={(e) => setFromEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-4 py-2 bg-[#0a0a0a] border border-[#262626] rounded-lg focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600 transition-colors text-white placeholder-neutral-600"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-neutral-400 mb-1">SMTP Host</label>
                      <input
                        value={smtpHost}
                        onChange={(e) => setSmtpHost(e.target.value)}
                        placeholder="smtp.gmail.com"
                        className="w-full px-4 py-2 bg-[#0a0a0a] border border-[#262626] rounded-lg focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600 transition-colors text-white placeholder-neutral-600"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-neutral-400 mb-1">Port</label>
                      <input
                        value={smtpPort}
                        onChange={(e) => setSmtpPort(e.target.value)}
                        placeholder="587"
                        className="w-full px-4 py-2 bg-[#0a0a0a] border border-[#262626] rounded-lg focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600 transition-colors text-white placeholder-neutral-600"
                      />
                    </div>
                  </div>
                   <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-neutral-400 mb-1">Username</label>
                      <input
                        value={smtpUser}
                        onChange={(e) => setSmtpUser(e.target.value)}
                        placeholder="username"
                        className="w-full px-4 py-2 bg-[#0a0a0a] border border-[#262626] rounded-lg focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600 transition-colors text-white placeholder-neutral-600"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-neutral-400 mb-1">Password</label>
                      <input
                        type="password"
                        value={smtpPass}
                        onChange={(e) => setSmtpPass(e.target.value)}
                        placeholder="••••••••"
                        className="w-full px-4 py-2 bg-[#0a0a0a] border border-[#262626] rounded-lg focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600 transition-colors text-white placeholder-neutral-600"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <input
                      type="checkbox"
                      id="smtpSecure"
                      checked={smtpSecure}
                      onChange={(e) => setSmtpSecure(e.target.checked)}
                      className="rounded border-[#262626] bg-[#0a0a0a] text-red-600 focus:ring-red-600 focus:ring-offset-0"
                    />
                    <label htmlFor="smtpSecure" className="text-sm text-neutral-400 cursor-pointer select-none">Use Secure Connection (TLS/SSL)</label>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 bg-yellow-900/10 border border-yellow-900/20 rounded-lg flex gap-3">
                    <FiAlertTriangle className="text-yellow-600 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-yellow-600">
                      Data brokers ime ignore requests from disposable addresses. They want you to reply from the actual email account to prove it\u0026apos;s really you.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setDisposableLocalPart(generateDisposableLocalPart())}
                      className="px-4 py-2 bg-[#262626] border border-[#262626] text-neutral-300 font-medium rounded-lg hover:bg-[#333] hover:text-white transition-colors"
                    >
                      Generate Address
                    </button>
                    <code className="px-3 py-2 bg-[#0a0a0a] rounded-lg text-sm text-neutral-400 font-mono border border-[#262626]">
                       {disposableLocalPart ? `${disposableLocalPart}@...` : "No address yet"}
                    </code>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="bg-[#171717] border border-[#262626] rounded-xl overflow-hidden">
             <div className="px-6 py-4 border-b border-[#262626] flex items-center justify-between bg-[#1a1a1a]">
              <div className="flex items-center gap-2">
                <FiList className="text-neutral-500" />
                <h2 className="font-medium text-white">Who we\u0026apos;re emailing ({BROKERS.length})</h2>
              </div>
            </div>
            <div className="divide-y divide-[#262626] max-h-[300px] overflow-y-auto custom-scrollbar">
               {BROKERS.map((b) => (
                  <div key={b.id} className="px-6 py-3 hover:bg-[#202020] flex justify-between items-center group transition-colors">
                    <div>
                      <div className="font-medium text-neutral-200 text-sm">{b.name}</div>
                      <div className="text-xs text-neutral-500">{b.contactEmail}</div>
                    </div>
                     <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                        <span className="text-xs text-neutral-600">Ready</span>
                     </div>
                  </div>
               ))}
            </div>
             <div className="p-6 border-t border-[#262626] bg-[#1a1a1a]">
               <button
                  type="button"
                  onClick={onSendAll}
                  disabled={isSending || !identityEmail}
                  className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-red-900/20"
                >
                  {isSending ? <FiRefreshCw className="animate-spin" /> : <FiSend />}
                  {isSending ? "Queueing..." : "Start Sending"}
                </button>
             </div>
          </div>

          <div className="bg-[#171717] border border-[#262626] rounded-xl overflow-hidden">
             <div className="px-6 py-4 border-b border-[#262626] flex items-center justify-between bg-[#1a1a1a]">
               <div className="flex items-center gap-2">
                <FiList className="text-neutral-500" />
                <h2 className="font-medium text-white">History</h2>
              </div>
              <button
                onClick={refreshLogs}
                disabled={logsLoading || !identityEmail}
                className="text-neutral-500 hover:text-white disabled:opacity-30 transition-colors"
                title="Refresh Logs"
              >
                <FiRefreshCw className={logsLoading ? "animate-spin" : ""} />
              </button>
            </div>
             <div className="divide-y divide-[#262626]">
               {logs.length === 0 ? (
                 <div className="p-8 text-center text-neutral-600 text-sm">
                   No requests logged yet.
                 </div>
               ) : (
                 logs.map((log) => (
                   <div key={log.id} className="group">
                     <div
                        className="px-6 py-4 cursor-pointer hover:bg-[#202020] flex items-center justify-between transition-colors"
                        onClick={() => setExpandedLog(expandedLog === log.id ? null : log.id)}
                     >
                       <div className="flex items-center gap-3">
                         <div className="mt-0.5">{getStatusIcon(log.status)}</div>
                         <div>
                            <div className="text-sm font-medium text-neutral-200">{log.subject}</div>
                            <div className="text-xs text-neutral-500 flex items-center gap-2">
                              <span>{log.sendFromMode}</span>
                              <span>•</span>
                              <span>{log.status}</span>
                            </div>
                         </div>
                       </div>
                       <div className="text-neutral-600">
                         {expandedLog === log.id ? <FiChevronUp /> : <FiChevronDown />}
                       </div>
                     </div>
                     {expandedLog === log.id && (
                       <div className="px-6 pb-4 bg-[#151515] border-t border-[#262626] text-xs">
                          {log.error && (
                            <div className="mb-2 p-2 text-red-400 bg-red-900/10 border border-red-900/20 rounded mt-4">
                              <strong>Error:</strong> {log.error}
                            </div>
                          )}
                          <div className="font-mono text-neutral-400 whitespace-pre-wrap bg-[#0a0a0a] border border-[#262626] p-3 rounded-lg overflow-x-auto mt-3">
                            {log.body}
                          </div>
                          {log.providerMessageId && (
                            <div className="mt-2 text-neutral-600">ID: {log.providerMessageId}</div>
                          )}
                       </div>
                     )}
                   </div>
                 ))
               )}
            </div>
          </div>
        </div>
        
        <div className="mt-12 text-center text-xs text-neutral-600">
          <p>We don\u0026apos;t save your passwords. They just live in your browser session for a bit.</p>
        </div>
      </div>
    </div>
  );
}
