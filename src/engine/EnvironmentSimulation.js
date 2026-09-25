/**
 * CircuitVerse Cyber-Physical Environment Simulation Engine
 * Decoupled from 3D rendering. Computes real-world physical and
 * environmental telemetry, and feeds mathematically accurate models into
 * the electronics circuit simulation and virtual microcontroller.
 */

export class EnvironmentSimulation {
  constructor(initial = {}) {
    this.sunlight = initial.sunlight ?? 850;           // W/m² (Direct Solar Insolation)
    this.temperature = initial.temperature ?? 32;       // °C (Ambient Air Temperature)
    this.clouds = initial.clouds ?? 0;                 // 0 - 100%
    this.rainRate = initial.rainRate ?? 0;             // mm/h
    this.gasConcentration = initial.gasConcentration ?? 420; // ppm (CO2 / VOC concentration)
    this.soilMoisture = initial.soilMoisture ?? 35;     // 0 - 100% (Volumetric soil water content)
    this.windSpeed = initial.windSpeed ?? 3.5;          // m/s
    this.timeOfDay = initial.timeOfDay ?? '10:30 AM';
    this.personDistance = initial.personDistance ?? 2.8; // Distance to player / person in meters
    this.personMoving = initial.personMoving ?? false;
    this.panelTilt = initial.panelTilt ?? 35;           // degrees (Solar PV panel tilt)
  }

  /**
   * Parse timeOfDay string e.g. "10:30 AM" or "05:45 PM" into decimal hour (0.0 - 24.0)
   */
  getDecimalHour() {
    try {
      const parts = this.timeOfDay.trim().split(' ');
      const timeParts = parts[0].split(':');
      let h = parseInt(timeParts[0], 10);
      const m = parseInt(timeParts[1] || '0', 10);
      const isPM = parts[1] && parts[1].toUpperCase() === 'PM';
      if (isPM && h < 12) h += 12;
      if (!isPM && h === 12) h = 0;
      return h + m / 60.0;
    } catch {
      return 12.0;
    }
  }

  /**
   * Solar Elevation Angle (degrees above horizon) based on time of day
   */
  getSolarElevation() {
    const hour = this.getDecimalHour();
    // Dawn ~6:00, Noon ~12:00, Dusk ~18:30
    if (hour < 5.8 || hour > 18.7) return 0;
    const progress = (hour - 5.8) / (18.7 - 5.8); // 0 to 1
    return Math.sin(progress * Math.PI) * 75.0;   // Peak at ~75° elevation
  }

  /**
   * Solar Azimuth Angle (degrees from North)
   */
  getSolarAzimuth() {
    const hour = this.getDecimalHour();
    return ((hour - 6) / 12) * 180.0; // 0° East at 6AM to 180° West at 6PM
  }

  /**
   * Effective Solar Irradiance on the Tilted PV Panel (W/m²)
   * Uses real mathematical cosine projection: G_eff = G_sun * cos(theta_incidence) * cloud_attenuation
   */
  calculateEffectiveIrradiance() {
    const elev = this.getSolarElevation();
    if (elev <= 0) return 0;

    const elevRad = (elev * Math.PI) / 180;
    const tiltRad = (this.panelTilt * Math.PI) / 180;

    // Angle of incidence cos factor
    const cosIncidence = Math.max(0, Math.sin(elevRad) * Math.cos(tiltRad) + Math.cos(elevRad) * Math.sin(tiltRad));
    const cloudFactor = Math.max(0.08, 1 - this.clouds / 115);
    
    return Number((this.sunlight * cosIncidence * cloudFactor).toFixed(1));
  }

  /**
   * Mathematical Solar PV Panel Electrical Model
   * Power ≈ efficiency * Area * Irradiance
   * Accounts for cell temperature coefficient: Voc drops as panel heats up
   */
  calculateSolarPVOutput() {
    const G_eff = this.calculateEffectiveIrradiance();
    if (G_eff < 5) {
      return { voltage: 0.0, current: 0.0, power: 0.0, irradiance: 0 };
    }

    // Standard Test Conditions (STC): 10W Panel, Voc=6.2V, Isc=0.52A at 1000 W/m², 25°C
    const tempCoeff = 0.0035; // -0.35%/°C
    const deltaT = Math.max(0, this.temperature - 25);
    const Voc_temp = 6.2 * (1 - tempCoeff * deltaT);

    // Approximate Vmp and Imp
    const calcV = Number(Math.max(0.2, (Voc_temp * (0.80 + 0.12 * Math.min(1, G_eff / 600)))).toFixed(2));
    const calcI = Number(Math.max(0.01, (0.50 * (G_eff / 850))).toFixed(2));
    const calcP = Number((calcV * calcI).toFixed(2));

    return {
      voltage: calcV,
      current: calcI,
      power: calcP,
      irradiance: G_eff
    };
  }

  /**
   * LDR (Light Dependent Resistor) Sensor Model
   * Resistance drops exponentially with ambient lux / irradiance
   */
  calculateLDR() {
    const G_eff = this.calculateEffectiveIrradiance();
    const lux = Math.max(1, G_eff * 1.25);
    // Standard GL5528 LDR formula: R = 500 * (10 / lux)^0.7 kOhms
    const rLdr = Math.max(150, Math.min(1000000, 50000 * Math.pow(10 / lux, 0.72)));
    // In a 10k fixed resistor voltage divider connected to 5V
    const vOut = Number((5.0 * (10000 / (rLdr + 10000))).toFixed(2));
    return {
      resistance: Math.round(rLdr),
      voltage: vOut,
      adcValue: Math.round((vOut / 5.0) * 1023)
    };
  }

  /**
   * Temperature Sensor Model (LM35 Precision Centigrade Sensor)
   * 10 mV / °C output scale (e.g. 32°C -> 0.320 V)
   */
  calculateTemperatureSensor() {
    const vOut = Number((Math.max(0, this.temperature) * 0.010).toFixed(3));
    return {
      tempCelsius: this.temperature,
      tempFahrenheit: Number((this.temperature * 1.8 + 32).toFixed(1)),
      voltage: vOut,
      adcValue: Math.round((vOut / 5.0) * 1023)
    };
  }

  /**
   * MQ Gas / Smoke Sensor Model (e.g. MQ-2 / MQ-135)
   * Analog output rises logarithmically with gas ppm
   */
  calculateGasSensor() {
    const ppm = this.gasConcentration;
    // Clean air reference ~400ppm -> 0.4V; Danger 1500ppm+ -> 4.5V
    const norm = Math.max(0, Math.min(1, (ppm - 350) / 1650));
    const vOut = Number((0.4 + norm * 4.2).toFixed(2));
    return {
      ppm: ppm,
      voltage: vOut,
      adcValue: Math.round((vOut / 5.0) * 1023),
      hazardLevel: ppm > 1200 ? 'CRITICAL' : (ppm > 800 ? 'WARNING' : 'NORMAL')
    };
  }

  /**
   * Soil Moisture Sensor Model (Capacitive Hygrometer)
   * Soil moisture 0% (Air/Dry) to 100% (Submerged)
   */
  calculateSoilMoistureSensor() {
    const moisture = this.soilMoisture;
    // High moisture -> high conductivity -> higher ADC reading (or inverted depending on probe)
    const vOut = Number((0.5 + (moisture / 100) * 4.2).toFixed(2));
    return {
      moisturePercent: moisture,
      voltage: vOut,
      adcValue: Math.round((vOut / 5.0) * 1023),
      status: moisture < 25 ? 'DRY_IRRIGATE_NEEDED' : (moisture > 75 ? 'SATURATED' : 'OPTIMAL')
    };
  }

  /**
   * PIR (Passive Infrared) Motion Sensor Model
   * Detects infrared temperature signatures of moving people within 5m
   */
  calculatePIRSensor() {
    const inRange = this.personDistance <= 4.8;
    const isTriggered = inRange && this.personMoving;
    return {
      triggered: isTriggered,
      digitalOut: isTriggered ? 1 : 0,
      voltage: isTriggered ? 3.3 : 0.0,
      detectionDistance: Number(this.personDistance.toFixed(2))
    };
  }

  /**
   * Ultrasonic Distance Sensor Model (HC-SR04)
   * Calculates time of flight: Distance = (Echo Pulse * Speed of Sound) / 2
   */
  calculateUltrasonicSensor() {
    const distCm = Math.max(2, Math.min(400, Number((this.personDistance * 100).toFixed(1))));
    // Speed of sound c = 331.3 + 0.606 * T
    const cAir = 331.3 + 0.606 * this.temperature;
    const pulseUs = Math.round((2 * (distCm / 100) / cAir) * 1000000);
    return {
      distanceCm: distCm,
      distanceMeters: Number((distCm / 100).toFixed(2)),
      echoDurationMicroseconds: pulseUs
    };
  }

  /**
   * Get full telemetry snapshot package for real-time distribution
   */
  getTelemetrySnapshot() {
    return {
      solar: this.calculateSolarPVOutput(),
      ldr: this.calculateLDR(),
      temperature: this.calculateTemperatureSensor(),
      gas: this.calculateGasSensor(),
      soil: this.calculateSoilMoistureSensor(),
      pir: this.calculatePIRSensor(),
      ultrasonic: this.calculateUltrasonicSensor(),
      environment: {
        sunlight: this.sunlight,
        temperature: this.temperature,
        clouds: this.clouds,
        rainRate: this.rainRate,
        gasConcentration: this.gasConcentration,
        soilMoisture: this.soilMoisture,
        windSpeed: this.windSpeed,
        timeOfDay: this.timeOfDay,
        personDistance: this.personDistance
      }
    };
  }
}
