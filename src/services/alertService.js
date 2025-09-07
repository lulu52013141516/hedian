// 报警系统服务
class AlertService {
  constructor() {
    this.alerts = [];
    this.alertLevels = {
      INFO: { level: 1, name: '信息', color: '#1890ff', sound: null },
      WARNING: { level: 2, name: '警告', color: '#faad14', sound: 'warning' },
      CRITICAL: { level: 3, name: '严重', color: '#f5222d', sound: 'critical' },
      EMERGENCY: { level: 4, name: '紧急', color: '#722ed1', sound: 'emergency' }
    };
    this.alertCallbacks = [];
    this.audioContext = null;
    this.sounds = {};
    this.alertHistory = [];
    this.maxHistorySize = 1000;
  }

  // 初始化音频上下文
  initAudio() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      this.loadSounds();
    }
  }

  // 加载报警音效
  loadSounds() {
    // 生成不同频率的报警音
    this.sounds.warning = this.generateTone(800, 0.5);
    this.sounds.critical = this.generateTone(1000, 0.8);
    this.sounds.emergency = this.generateTone(1200, 1.0);
  }

  // 生成音调
  generateTone(frequency, duration) {
    return () => {
      if (!this.audioContext) return;
      
      const oscillator = this.audioContext.createOscillator();
      const gainNode = this.audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(this.audioContext.destination);
      
      oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
      oscillator.type = 'sine';
      
      gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);
      
      oscillator.start(this.audioContext.currentTime);
      oscillator.stop(this.audioContext.currentTime + duration);
    };
  }

  // 创建报警
  createAlert(sensorType, sensorName, value, threshold, level, message, location = '未知位置') {
    const alert = {
      id: Date.now() + Math.random(),
      timestamp: new Date(),
      sensorType,
      sensorName,
      value,
      threshold,
      level,
      message,
      location,
      status: 'active', // active, acknowledged, resolved
      acknowledgedBy: null,
      acknowledgedAt: null,
      resolvedAt: null
    };

    this.alerts.push(alert);
    this.addToHistory(alert);

    // 播放报警音
    this.playAlertSound(level);

    // 触发回调
    this.triggerCallbacks(alert);

    // 自动处理低级别报警
    if (level === 'INFO') {
      setTimeout(() => {
        this.autoResolveAlert(alert.id);
      }, 30000); // 30秒后自动解决信息级报警
    }

    return alert;
  }

  // 播放报警音
  playAlertSound(level) {
    this.initAudio();
    const alertConfig = this.alertLevels[level];
    if (alertConfig && alertConfig.sound && this.sounds[alertConfig.sound]) {
      // 根据级别重复播放
      const repeatCount = alertConfig.level;
      for (let i = 0; i < repeatCount; i++) {
        setTimeout(() => {
          this.sounds[alertConfig.sound]();
        }, i * 1000);
      }
    }
  }

  // 确认报警
  acknowledgeAlert(alertId, acknowledgedBy) {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert && alert.status === 'active') {
      alert.status = 'acknowledged';
      alert.acknowledgedBy = acknowledgedBy;
      alert.acknowledgedAt = new Date();
      this.triggerCallbacks(alert);
    }
  }

  // 解决报警
  resolveAlert(alertId, resolvedBy) {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert) {
      alert.status = 'resolved';
      alert.resolvedAt = new Date();
      this.triggerCallbacks(alert);
    }
  }

  // 自动解决报警
  autoResolveAlert(alertId) {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert && alert.status === 'active') {
      this.resolveAlert(alertId, '系统自动');
    }
  }

  // 获取活跃报警
  getActiveAlerts() {
    return this.alerts.filter(alert => alert.status === 'active');
  }

  // 获取所有报警
  getAllAlerts() {
    return [...this.alerts];
  }

  // 获取报警历史
  getAlertHistory() {
    return [...this.alertHistory];
  }

  // 按级别获取报警
  getAlertsByLevel(level) {
    return this.alerts.filter(alert => alert.level === level);
  }

  // 按传感器类型获取报警
  getAlertsBySensor(sensorType) {
    return this.alerts.filter(alert => alert.sensorType === sensorType);
  }

  // 添加报警历史
  addToHistory(alert) {
    this.alertHistory.unshift(alert);
    if (this.alertHistory.length > this.maxHistorySize) {
      this.alertHistory = this.alertHistory.slice(0, this.maxHistorySize);
    }
  }

  // 设置报警回调
  setAlertCallback(callback) {
    this.alertCallbacks.push(callback);
  }

  // 触发回调
  triggerCallbacks(alert) {
    this.alertCallbacks.forEach(callback => {
      try {
        callback(alert);
      } catch (error) {
        console.error('报警回调执行失败:', error);
      }
    });
  }

  // 清除所有报警
  clearAllAlerts() {
    this.alerts = [];
  }

  // 清除已解决的报警
  clearResolvedAlerts() {
    this.alerts = this.alerts.filter(alert => alert.status !== 'resolved');
  }

  // 获取报警统计
  getAlertStatistics() {
    const stats = {
      total: this.alerts.length,
      active: this.getActiveAlerts().length,
      acknowledged: this.alerts.filter(a => a.status === 'acknowledged').length,
      resolved: this.alerts.filter(a => a.status === 'resolved').length,
      byLevel: {}
    };

    Object.keys(this.alertLevels).forEach(level => {
      stats.byLevel[level] = this.getAlertsByLevel(level).length;
    });

    return stats;
  }

  // 检查传感器值并创建报警
  checkSensorValue(sensorType, sensorName, value, thresholds) {
    const alerts = [];

    if (value < thresholds.critical.min || value > thresholds.critical.max) {
      alerts.push(this.createAlert(
        sensorType,
        sensorName,
        value,
        thresholds.critical,
        'CRITICAL',
        `${sensorName}值超出严重阈值范围: ${value}`,
        '传感器监测点'
      ));
    } else if (value < thresholds.warning.min || value > thresholds.warning.max) {
      alerts.push(this.createAlert(
        sensorType,
        sensorName,
        value,
        thresholds.warning,
        'WARNING',
        `${sensorName}值超出警告阈值范围: ${value}`,
        '传感器监测点'
      ));
    } else if (value < thresholds.normal.min || value > thresholds.normal.max) {
      alerts.push(this.createAlert(
        sensorType,
        sensorName,
        value,
        thresholds.normal,
        'INFO',
        `${sensorName}值超出正常范围: ${value}`,
        '传感器监测点'
      ));
    }

    return alerts;
  }
}

// 创建单例实例
const alertService = new AlertService();
export default alertService;
