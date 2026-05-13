import React, { useMemo } from 'react';
import { motion } from 'motion/react';

export default function AudioVisualizer({ isPlaying, color }: { isPlaying: boolean, color?: string }) {
  const bars = useMemo(() => Array.from({ length: 40 }), []);

  return (
    <div className="flex items-center justify-center gap-1 h-32 w-full">
      {bars.map((_, i) => (
        <motion.div
          key={i}
          initial={{ height: 4 }}
          animate={{ 
            height: isPlaying ? [4, Math.random() * 80 + 20, 4] : 4,
            opacity: isPlaying ? [0.3, 0.8, 0.3] : 0.3
          }}
          transition={{
            duration: isPlaying ? Math.random() * 0.5 + 0.5 : 1,
            repeat: Infinity,
            ease: "easeInOut",
            delay: i * 0.02
          }}
          className="w-1 rounded-full"
          style={{ 
            background: isPlaying 
              ? 'linear-gradient(to top, #22d3ee, #ec4899)' 
              : '#1f2937' 
          }}
        />
      ))}
    </div>
  );
}
