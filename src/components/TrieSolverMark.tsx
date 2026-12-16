import { motion } from 'framer-motion';

export function TrieSolverMark({
  className = 'w-9 h-9',
  animated = false,
}: {
  className?: string;
  animated?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 1600 1600"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="TrieSolver branching path emblem"
    >
      {/* Left & Right slate branches */}
      <line
        x1="800"
        y1="499"
        x2="492"
        y2="807"
        className="stroke-[#9aa5c0] dark:stroke-[#7480a8]"
        strokeWidth="64"
        strokeLinecap="round"
      />
      <line
        x1="800"
        y1="499"
        x2="1108"
        y2="807"
        className="stroke-[#9aa5c0] dark:stroke-[#7480a8]"
        strokeWidth="64"
        strokeLinecap="round"
      />

      {/* Center bold teal spine */}
      {animated ? (
        <motion.line
          x1="800"
          y1="499"
          x2="800"
          y2="1087"
          className="stroke-[#0d7f7c] dark:stroke-[#2dd4bf]"
          strokeWidth="84"
          strokeLinecap="round"
          initial={{ pathLength: 0.15, opacity: 0.6 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
        />
      ) : (
        <line
          x1="800"
          y1="499"
          x2="800"
          y2="1087"
          className="stroke-[#0d7f7c] dark:stroke-[#2dd4bf]"
          strokeWidth="84"
          strokeLinecap="round"
        />
      )}

      {/* Root node */}
      <circle cx="800" cy="499" r="84" className="fill-[#0d7f7c] dark:fill-[#2dd4bf]" />
      {/* Left slate node */}
      <circle cx="492" cy="807" r="70" className="fill-[#9aa5c0] dark:fill-[#7480a8]" />
      {/* Right slate node */}
      <circle cx="1108" cy="807" r="70" className="fill-[#9aa5c0] dark:fill-[#7480a8]" />
      {/* Mid spine node */}
      <circle cx="800" cy="807" r="84" className="fill-[#0d7f7c] dark:fill-[#2dd4bf]" />
      {/* Terminal node */}
      <circle cx="800" cy="1087" r="98" className="fill-[#0d7f7c] dark:fill-[#2dd4bf]" />
    </svg>
  );
}

export function TrieSolverWordmark({ showMark = true }: { showMark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      {showMark && <TrieSolverMark className="w-8 h-8 shrink-0" />}
      <span className="text-lg font-bold tracking-tight text-[#0f1b3d] dark:text-[#e6edf7]">
        Trie<span className="text-[#0d7f7c] dark:text-[#2dd4bf]">Solver</span>
      </span>
    </span>
  );
}
