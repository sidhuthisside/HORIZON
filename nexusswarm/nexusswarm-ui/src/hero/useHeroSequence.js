import { useState, useRef, useEffect } from 'react';

export function useHeroSequence() {
  const [coverageState, setCoverageState] = useState(0);
  const coverageRef = useRef(0);
  
  const [seq, setSeq] = useState({
    showStatus: false,
    showCounter: false,
    showScanline: false,
    showTitle: false,
    showSubtitle: false,
    showDesc: false,
    showButton: false,
    showRoles: false,
    isComplete: false
  });

  // Call this from the rAF loop
  const updateCoverage = (cov) => {
    // Only trigger React re-renders when crossing thresholds to save CPU
    const c = Math.floor(cov * 100);
    if (c > coverageRef.current) {
        coverageRef.current = c;
        if (c % 5 === 0 || c >= 100) setCoverageState(c); // Update ui counter sporadically

        setSeq(prev => {
            let next = { ...prev };
            let changed = false;

            if (c >= 2 && !prev.showStatus) { next.showStatus = true; changed = true; }
            if (c >= 8 && !prev.showCounter) { next.showCounter = true; changed = true; }
            if (c >= 12 && !prev.showScanline) { next.showScanline = true; changed = true; }
            if (c >= 18 && !prev.showTitle) { next.showTitle = true; changed = true; }
            if (c >= 25 && !prev.showSubtitle) { next.showSubtitle = true; changed = true; }
            if (c >= 30 && !prev.showDesc) { next.showDesc = true; changed = true; }
            if (c >= 35 && !prev.showButton) { next.showButton = true; changed = true; }
            if (c >= 60 && !prev.showRoles) { next.showRoles = true; changed = true; }
            if (c >= 80 && !prev.isComplete) { next.isComplete = true; changed = true; }

            return changed ? next : prev;
        });
    }
  };

  return { seq, currentCoverage: coverageState, updateCoverage, coverageRef };
}
