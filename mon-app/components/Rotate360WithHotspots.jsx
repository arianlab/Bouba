import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Maximize2, X, Info, ZoomIn, ZoomOut, RotateCw } from 'lucide-react';

const Rotate360WithHotspots = ({ product }) => {
  const [currentFrame, setCurrentFrame] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [selectedHotspot, setSelectedHotspot] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [autoRotate, setAutoRotate] = useState(true);
  
  const containerRef = useRef(null);
  const totalFrames = product?.spritesheet_frames || 36;
  const hotspots = product?.hotspots || [];

  // Auto-rotation
  useEffect(() => {
    if (!autoRotate || isDragging) return;

    const interval = setInterval(() => {
      setCurrentFrame(prev => (prev + 1) % totalFrames);
    }, 100);

    return () => clearInterval(interval);
  }, [autoRotate, isDragging, totalFrames]);

  // Gestion du drag
  const handleMouseDown = (e) => {
    setIsDragging(true);
    setAutoRotate(false);
    setStartX(e.clientX || e.touches?.[0]?.clientX);
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;

    const currentX = e.clientX || e.touches?.[0]?.clientX;
    const diff = currentX - startX;
    const sensitivity = 5;

    if (Math.abs(diff) > sensitivity) {
      const direction = diff > 0 ? 1 : -1;
      setCurrentFrame(prev => {
        let next = prev + direction;
        if (next < 0) next = totalFrames - 1;
        if (next >= totalFrames) next = 0;
        return next;
      });
      setStartX(currentX);
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Hotspots pour la frame actuelle
  const currentHotspots = hotspots.filter(h => h.frame_index === currentFrame);

  // Calculer la position du sprite
  const spritePosition = {
    backgroundImage: `url(${product?.spritesheet_url})`,
    backgroundPosition: `-${currentFrame * 100}% 0`,
    backgroundSize: `${totalFrames * 100}% 100%`,
    transform: `scale(${zoom})`
  };

  return (
    <div className="relative w-full h-full bg-black rounded-3xl overflow-hidden">
      
      {/* Vue 360° */}
      <div
        ref={containerRef}
        className="relative w-full h-full cursor-grab active:cursor-grabbing select-none"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleMouseDown}
        onTouchMove={handleMouseMove}
        onTouchEnd={handleMouseUp}
      >
        {/* Spritesheet */}
        <div
          className="w-full h-full transition-transform duration-200"
          style={spritePosition}
        />

        {/* Hotspots */}
        <AnimatePresence>
          {currentHotspots.map((hotspot, index) => (
            <motion.button
              key={hotspot.id}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              whileHover={{ scale: 1.2 }}
              onClick={() => setSelectedHotspot(hotspot)}
              className="absolute w-10 h-10 bg-blue-600 rounded-full border-4 border-white shadow-2xl flex items-center justify-center hover:bg-blue-500 transition-colors z-10"
              style={{
                left: `${hotspot.x_percent}%`,
                top: `${hotspot.y_percent}%`,
                transform: 'translate(-50%, -50%)'
              }}
            >
              <span className="text-xl">{hotspot.icon || '📍'}</span>
              
              {/* Pulse animation */}
              <span className="absolute inset-0 bg-blue-500 rounded-full animate-ping opacity-75" />
            </motion.button>
          ))}
        </AnimatePresence>

        {/* Overlay Info */}
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between pointer-events-none">
          <div className="bg-black/60 backdrop-blur-md px-4 py-2 rounded-full flex items-center gap-2">
            <RotateCw size={16} className="text-blue-400" />
            <span className="text-sm font-bold">Vue 360°</span>
          </div>
          
          <div className="bg-black/60 backdrop-blur-md px-4 py-2 rounded-full text-sm font-mono">
            {currentFrame + 1} / {totalFrames}
          </div>
        </div>

        {/* Controls */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-3 pointer-events-auto">
          <button
            onClick={() => setZoom(prev => Math.max(1, prev - 0.2))}
            className="p-3 bg-black/60 backdrop-blur-md hover:bg-black/80 rounded-full transition-colors"
          >
            <ZoomOut size={20} />
          </button>

          <button
            onClick={() => setAutoRotate(!autoRotate)}
            className={`px-4 py-3 backdrop-blur-md rounded-full font-bold transition-colors ${
              autoRotate ? 'bg-blue-600 hover:bg-blue-500' : 'bg-black/60 hover:bg-black/80'
            }`}
          >
            {autoRotate ? 'Pause' : 'Auto'}
          </button>

          <button
            onClick={() => setZoom(prev => Math.min(3, prev + 0.2))}
            className="p-3 bg-black/60 backdrop-blur-md hover:bg-black/80 rounded-full transition-colors"
          >
            <ZoomIn size={20} />
          </button>

          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-3 bg-black/60 backdrop-blur-md hover:bg-black/80 rounded-full transition-colors"
          >
            <Maximize2 size={20} />
          </button>
        </div>

        {/* Instructions */}
        {!isDragging && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute bottom-20 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-md px-6 py-3 rounded-full text-sm pointer-events-none"
          >
            👆 Glissez pour faire tourner
          </motion.div>
        )}
      </div>

      {/* Hotspot Detail Modal */}
      <AnimatePresence>
        {selectedHotspot && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/80 backdrop-blur-xl flex items-center justify-center z-50 p-8"
            onClick={() => setSelectedHotspot(null)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 50 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 50 }}
              onClick={e => e.stopPropagation()}
              className="bg-white/10 backdrop-blur-2xl border border-white/20 rounded-3xl p-8 max-w-md w-full"
            >
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="text-4xl">{selectedHotspot.icon || '📍'}</div>
                  <div>
                    <h3 className="text-2xl font-black">{selectedHotspot.title}</h3>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedHotspot(null)}
                  className="p-2 hover:bg-white/10 rounded-full transition-colors"
                >
                  <X size={24} />
                </button>
              </div>

              <p className="text-white/70 leading-relaxed mb-6">
                {selectedHotspot.description}
              </p>

              <button
                onClick={() => setSelectedHotspot(null)}
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 rounded-2xl font-bold"
              >
                Fermer
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fullscreen Mode */}
      {isFullscreen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black z-[200] flex items-center justify-center"
        >
          <button
            onClick={() => setIsFullscreen(false)}
            className="absolute top-6 right-6 p-4 bg-white/10 hover:bg-white/20 rounded-full z-10"
          >
            <X size={24} />
          </button>

          <div className="w-full h-full max-w-6xl max-h-[90vh]">
            <Rotate360WithHotspots product={product} />
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default Rotate360WithHotspots;