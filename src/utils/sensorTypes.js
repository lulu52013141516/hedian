// 传感器类型定义和阈值配置
export const SENSOR_TYPES = {
  TEMPERATURE: {
    id: 'temperature',
    name: '温度',
    unit: '°C',
    icon: '🌡️',
    normalRange: { min: 18, max: 25 },
    warningRange: { min: 15, max: 30 },
    criticalRange: { min: 10, max: 35 }
  },
  HUMIDITY: {
    id: 'humidity',
    name: '湿度',
    unit: '%',
    icon: '💧',
    normalRange: { min: 40, max: 60 },
    warningRange: { min: 30, max: 70 },
    criticalRange: { min: 20, max: 80 }
  },
  GAS: {
    id: 'gas',
    name: '气体浓度',
    unit: 'ppm',
    icon: '💨',
    normalRange: { min: 0, max: 50 },
    warningRange: { min: 50, max: 100 },
    criticalRange: { min: 100, max: 1000 }
  },
  LIGHT: {
    id: 'light',
    name: '光照强度',
    unit: 'lux',
    icon: '💡',
    normalRange: { min: 200, max: 800 },
    warningRange: { min: 100, max: 1000 },
    criticalRange: { min: 50, max: 1500 }
  },
  SMOKE: {
    id: 'smoke',
    name: '烟雾浓度',
    unit: '%',
    icon: '🔥',
    normalRange: { min: 0, max: 5 },
    warningRange: { min: 5, max: 15 },
    criticalRange: { min: 15, max: 100 }
  },
  PRESSURE: {
    id: 'pressure',
    name: '压力',
    unit: 'kPa',
    icon: '📊',
    normalRange: { min: 95, max: 105 },
    warningRange: { min: 90, max: 110 },
    criticalRange: { min: 85, max: 115 }
  },
  LIQUID_LEVEL: {
    id: 'liquidLevel',
    name: '液位',
    unit: '%',
    icon: '🌊',
    normalRange: { min: 20, max: 80 },
    warningRange: { min: 10, max: 90 },
    criticalRange: { min: 5, max: 95 }
  },
  WIND_SPEED: {
    id: 'windSpeed',
    name: '风速',
    unit: 'm/s',
    icon: '💨',
    normalRange: { min: 0, max: 5 },
    warningRange: { min: 5, max: 10 },
    criticalRange: { min: 10, max: 20 }
  },
  VOLTAGE: {
    id: 'voltage',
    name: '电压',
    unit: 'V',
    icon: '⚡',
    normalRange: { min: 220, max: 240 },
    warningRange: { min: 200, max: 260 },
    criticalRange: { min: 180, max: 280 }
  },
  CURRENT: {
    id: 'current',
    name: '电流',
    unit: 'A',
    icon: '🔌',
    normalRange: { min: 0, max: 10 },
    warningRange: { min: 10, max: 15 },
    criticalRange: { min: 15, max: 20 }
  }
};

// 获取传感器状态
export const getSensorStatus = (sensorType, value) => {
  const config = SENSOR_TYPES[sensorType];
  if (!config) return 'unknown';

  if (value >= config.criticalRange.min && value <= config.criticalRange.max) {
    return 'critical';
  } else if (value >= config.warningRange.min && value <= config.warningRange.max) {
    return 'warning';
  } else if (value >= config.normalRange.min && value <= config.normalRange.max) {
    return 'normal';
  } else {
    return 'critical';
  }
};

// 获取状态颜色
export const getStatusColor = (status) => {
  switch (status) {
    case 'normal': return '#2ed573';
    case 'warning': return '#ffa502';
    case 'critical': return '#ff4757';
    default: return '#747d8c';
  }
};

// 获取状态文本
export const getStatusText = (status) => {
  switch (status) {
    case 'normal': return '正常';
    case 'warning': return '警告';
    case 'critical': return '严重';
    default: return '未知';
  }
};
