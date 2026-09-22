import React, { useState, useEffect } from 'react';
import OpenWorldNav from './components/OpenWorldNav';
import LeftIconToolbar from './components/LeftIconToolbar';
import ComponentPalette from './components/ComponentPalette';
import CircuitBuilder2D from './components/CircuitBuilder2D';
import ThreeCanvasFPP from './components/ThreeCanvasFPP';
import EnvironmentFloatingHUD from './components/EnvironmentFloatingHUD';
import BottomToolbar from './components/BottomToolbar';

export default function App() {
  // Navigation & Layers
  const [activeScene, setActiveScene] = useState('house'); // 'house' | 'farm' | 'factory' | 'road'
  const [activeLayer, setActiveLayer] = useState('3d');    // '2d' | '3d'
  const [activeTool, setActiveTool] = useState('select');
  const [activeWeather, setActiveWeather] = useState('Sunny');

  // Environmental Parameters
  const [sunlight, setSunlight] = useState(800); // W/m^2
  const [temperature, setTemperature] = useState(32); // °C
  const [clouds, setClouds] = useState(0); // %
  const [timeOfDay, setTimeOfDay] = useState('10:30 AM');
  const [isRunning, setIsRunning] = useState(true);

  // Electrical Telemetry
  const [voltage, setVoltage] = useState(4.98);
  const [current, setCurrent] = useState(0.48);
  const [power, setPower] = useState(2.50);
  const [history, setHistory] = useState([4.1, 4.3, 4.6, 4.8, 4.95, 4.98, 4.97, 4.98]);

  // 2D Circuit Components & Wires State
  const [placedComponents, setPlacedComponents] = useState([
    { id: 'solar_1', type: 'solar', label: 'Solar Panel (10W)', x: 60, y: 120 },
    { id: 'ctrl_1', type: 'controller', label: 'Charge Controller', x: 260, y: 140 },
    { id: 'led_1', type: 'led', label: 'Indicator LED', x: 440, y: 160 },
    { id: 'meter_1', type: 'multimeter', label: 'Digital Multimeter', x: 570, y: 120 }
  ]);
  const [wires, setWires] = useState([
    { id: 'w1', from: 'solar_1:pin1', to: 'ctrl_1:pin1', color: '#ef4444' },
    { id: 'w2', from: 'solar_1:pin2', to: 'ctrl_1:pin2', color: '#000000' },
    { id: 'w3', from: 'ctrl_1:pin1', to: 'led_1:pin1', color: '#ef4444' },
    { id: 'w4', from: 'ctrl_1:pin2', to: 'led_1:pin2', color: '#000000' },
    { id: 'w5', from: 'led_1:pin1', to: 'meter_1:pin1', color: '#ef4444' },
    { id: 'w6', from: 'led_1:pin2', to: 'meter_1:pin2', color: '#000000' }
  ]);
  const [selectedComp, setSelectedComp] = useState(null);

  // Handle weather preset selection
  useEffect(() => {
    if (activeWeather === 'Sunny') {
      setSunlight(850);
      setClouds(0);
      setTemperature(32);
      setTimeOfDay('10:30 AM');
    } else if (activeWeather === 'Cloudy') {
      setSunlight(420);
      setClouds(65);
      setTemperature(24);
      setTimeOfDay('01:30 PM');
    } else if (activeWeather === 'Evening') {
      setSunlight(250);
      setClouds(15);
      setTemperature(26);
      setTimeOfDay('05:45 PM');
    } else if (activeWeather === 'Rainy') {
      setSunlight(120);
      setClouds(90);
      setTemperature(19);
      setTimeOfDay('11:00 AM');
    } else if (activeWeather === 'Night') {
      setSunlight(0);
      setClouds(10);
      setTemperature(18);
      setTimeOfDay('09:30 PM');
    }
  }, [activeWeather]);

  // Live simulation tick (Photovoltaic curve calculation)
  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      // Calculate voltage based on sunlight and clouds
      const effectiveSun = Math.max(0, sunlight * (1 - clouds / 120));
      const calcV = Number(Math.max(0.2, (effectiveSun / 800) * 5.21).toFixed(2));
      const calcI = Number(Math.max(0.02, calcV * 0.096).toFixed(2));
      const calcP = Number((calcV * calcI).toFixed(2));

      setVoltage(calcV);
      setCurrent(calcI);
      setPower(calcP);
      setHistory((prev) => [...prev.slice(-25), calcV]);
    }, 400);

    return () => clearInterval(interval);
  }, [isRunning, sunlight, clouds]);

  // Add component from right sidebar drawer to 2D canvas
  const handleAddComponent = (type, label) => {
    const id = `${type}_${Date.now()}`;
    const newComp = {
      id,
      type,
      label,
      x: 180 + (placedComponents.length % 3) * 120,
      y: 130 + Math.floor(placedComponents.length / 3) * 90
    };
    setPlacedComponents((prev) => [...prev, newComp]);
    setSelectedComp(newComp);
  };

  const handleReset = () => {
    setSunlight(800);
    setTemperature(32);
    setClouds(0);
    setTimeOfDay('10:30 AM');
    setActiveWeather('Sunny');
    setVoltage(4.98);
  };

  const handleScreenshot = () => {
    alert('📸 Captured high-resolution snapshot of CircuitVerse Open-World Lab!');
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-slate-950 text-slate-100 flex flex-col font-sans select-none">
      {/* Top Navbar */}
      <OpenWorldNav
        activeScene={activeScene}
        setActiveScene={setActiveScene}
        activeLayer={activeLayer}
        setActiveLayer={setActiveLayer}
        temperature={temperature}
        timeOfDay={timeOfDay}
      />

      {/* Main Workspace Frame */}
      <div className="flex-1 flex relative overflow-hidden">
        {/* Left Toolbar */}
        <LeftIconToolbar
          activeTool={activeTool}
          setActiveTool={(tool) => {
            setActiveTool(tool);
            if (tool === 'wiring' || tool === 'components') {
              setActiveLayer('2d');
            }
          }}
        />

        {/* Center Viewport Area (Switchable between 3D FPP World & 2D Builder) */}
        <div className="flex-1 relative overflow-hidden bg-slate-950">
          {activeLayer === '3d' ? (
            <>
              {/* 3D Rooftop First Person World */}
              <ThreeCanvasFPP
                sunlightIntensity={sunlight}
                temperature={temperature}
                clouds={clouds}
                timeOfDay={timeOfDay}
                voltage={voltage}
                current={current}
                power={power}
              />

              {/* Floating Environment HUD & Laptop Scope View */}
              <EnvironmentFloatingHUD
                sunlight={sunlight}
                setSunlight={setSunlight}
                temperature={temperature}
                setTemperature={setTemperature}
                clouds={clouds}
                setClouds={setClouds}
                timeOfDay={timeOfDay}
                setTimeOfDay={setTimeOfDay}
                voltage={voltage}
                current={current}
                history={history}
              />
            </>
          ) : (
            /* 2D Schematic & Breadboard Assembly Layer */
            <div className="p-4 h-full flex flex-col">
              <CircuitBuilder2D
                placedComponents={placedComponents}
                setPlacedComponents={setPlacedComponents}
                wires={wires}
                setWires={setWires}
                onExecuteIn3D={() => setActiveLayer('3d')}
              />
            </div>
          )}

          {/* Bottom Toolbar with Weather Presets & Run/Reset */}
          <BottomToolbar
            activeWeather={activeWeather}
            setActiveWeather={setActiveWeather}
            isRunning={isRunning}
            setIsRunning={setIsRunning}
            onReset={handleReset}
            onScreenshot={handleScreenshot}
          />
        </div>

        {/* Right Sidebar Component Drawer & Properties */}
        <ComponentPalette
          onAddComponent={handleAddComponent}
          selectedComponent={selectedComp}
        />
      </div>
    </div>
  );
}
