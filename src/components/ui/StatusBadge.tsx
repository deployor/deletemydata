"use client";

import { FiCheckCircle, FiClock, FiAlertCircle, FiXCircle, FiLoader } from "react-icons/fi";

type Status = "sent" | "queued" | "pending" | "failed" | "processing" | string | null;

interface StatusBadgeProps {
  status: Status;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const normalizedStatus = (status || "pending").toLowerCase();

  const config: Record<string, { icon: React.ReactNode; bg: string; text: string }> = {
    sent: {
      icon: <FiCheckCircle size={14} />,
      bg: "bg-green-100 dark:bg-green-900/30",
      text: "text-green-700 dark:text-green-400",
    },
    queued: {
      icon: <FiClock size={14} />,
      bg: "bg-yellow-100 dark:bg-yellow-900/30",
      text: "text-yellow-700 dark:text-yellow-400",
    },
    pending: {
      icon: <FiClock size={14} />,
      bg: "bg-gray-100 dark:bg-gray-800",
      text: "text-gray-600 dark:text-gray-400",
    },
    processing: {
      icon: <FiLoader size={14} className="animate-spin" />,
      bg: "bg-blue-100 dark:bg-blue-900/30",
      text: "text-blue-700 dark:text-blue-400",
    },
    failed: {
      icon: <FiXCircle size={14} />,
      bg: "bg-red-100 dark:bg-red-900/30",
      text: "text-red-700 dark:text-red-400",
    },
  };

  const statusConfig = config[normalizedStatus] || {
    icon: <FiAlertCircle size={14} />,
    bg: "bg-gray-100 dark:bg-gray-800",
    text: "text-gray-600 dark:text-gray-400",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${statusConfig.bg} ${statusConfig.text}`}
    >
      {statusConfig.icon}
      <span className="capitalize">{normalizedStatus}</span>
    </span>
  );
}
