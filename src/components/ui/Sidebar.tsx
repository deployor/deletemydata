"use client";

import { FiHome, FiSend, FiSettings, FiUser, FiList, FiShield } from "react-icons/fi";

type Tab = "dashboard" | "targets" | "logs" | "settings" | "profile";

interface SidebarProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
  identityEmail?: string;
}

const navItems: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: "dashboard", label: "Dashboard", icon: <FiHome size={20} /> },
  { id: "targets", label: "Targets", icon: <FiShield size={20} /> },
  { id: "logs", label: "Send Logs", icon: <FiList size={20} /> },
  { id: "settings", label: "Settings", icon: <FiSettings size={20} /> },
  { id: "profile", label: "Profile", icon: <FiUser size={20} /> },
];

export function Sidebar({ activeTab, onTabChange, identityEmail }: SidebarProps) {
  return (
    <aside className="w-64 bg-gray-900 text-white min-h-screen flex flex-col">
      <div className="p-6 border-b border-gray-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-red-600 flex items-center justify-center">
            <FiSend size={20} />
          </div>
          <div>
            <h1 className="font-bold text-lg">SpamGoAway</h1>
            <span className="text-xs text-gray-400">GDPR Request Tool</span>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {navItems.map((item) => (
            <li key={item.id}>
              <button
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  activeTab === item.id
                    ? "bg-red-600 text-white"
                    : "text-gray-400 hover:bg-gray-800 hover:text-white"
                }`}
              >
                {item.icon}
                <span className="font-medium">{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="p-4 border-t border-gray-800">
        <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-gray-800">
          <div className="w-8 h-8 rounded-full bg-red-600 flex items-center justify-center text-sm font-bold">
            {identityEmail ? identityEmail.charAt(0).toUpperCase() : "?"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">
              {identityEmail || "Not configured"}
            </p>
            <p className="text-xs text-gray-400">Identity Email</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
