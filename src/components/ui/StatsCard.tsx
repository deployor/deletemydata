"use client";

import { FiMail, FiSend, FiCheckCircle, FiClock, FiAlertTriangle } from "react-icons/fi";

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: "mail" | "send" | "success" | "pending" | "warning";
  color?: "red" | "green" | "yellow" | "blue" | "gray";
}

const iconMap = {
  mail: FiMail,
  send: FiSend,
  success: FiCheckCircle,
  pending: FiClock,
  warning: FiAlertTriangle,
};

const colorMap = {
  red: "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400",
  green: "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400",
  yellow: "bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400",
  blue: "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400",
  gray: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
};

export function StatsCard({ title, value, icon, color = "red" }: StatsCardProps) {
  const Icon = iconMap[icon];

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">{title}</p>
          <p className="text-3xl font-bold mt-1">{value}</p>
        </div>
        <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${colorMap[color]}`}>
          <Icon size={24} />
        </div>
      </div>
    </div>
  );
}
