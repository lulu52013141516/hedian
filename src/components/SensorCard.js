import React from 'react';
import { Card, Statistic, Progress, Tag } from 'antd';
import { getSensorStatus, getStatusColor, getStatusText, SENSOR_TYPES } from '../utils/sensorTypes';

const SensorCard = ({ sensorType, value, timestamp, isConnected = true }) => {
  const config = SENSOR_TYPES[sensorType];
  const status = getSensorStatus(sensorType, value);
  const statusColor = getStatusColor(status);
  const statusText = getStatusText(status);

  if (!config) {
    return (
      <Card className="sensor-card" style={{ textAlign: 'center' }}>
        <div>未知传感器类型</div>
      </Card>
    );
  }

  // 计算进度条百分比
  const getProgressPercent = () => {
    const range = config.criticalRange.max - config.criticalRange.min;
    const normalizedValue = Math.max(0, Math.min(100, 
      ((value - config.criticalRange.min) / range) * 100
    ));
    return normalizedValue;
  };

  // 获取进度条颜色
  const getProgressColor = () => {
    switch (status) {
      case 'normal': return '#2ed573';
      case 'warning': return '#ffa502';
      case 'critical': return '#ff4757';
      default: return '#747d8c';
    }
  };

  return (
    <Card 
      className="sensor-card"
      style={{ 
        marginBottom: 16,
        border: `2px solid ${statusColor}`,
        opacity: isConnected ? 1 : 0.6
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <span style={{ fontSize: '24px', marginRight: 8 }}>{config.icon}</span>
          <span style={{ fontSize: '16px', fontWeight: 'bold' }}>{config.name}</span>
        </div>
        <Tag color={statusColor} style={{ margin: 0 }}>
          {statusText}
        </Tag>
      </div>

      <Statistic
        value={value}
        suffix={config.unit}
        valueStyle={{ 
          color: statusColor,
          fontSize: '28px',
          fontWeight: 'bold'
        }}
      />

      <div style={{ marginTop: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <span style={{ fontSize: '12px', color: '#666' }}>正常范围</span>
          <span style={{ fontSize: '12px', color: '#666' }}>
            {config.normalRange.min} - {config.normalRange.max} {config.unit}
          </span>
        </div>
        <Progress
          percent={getProgressPercent()}
          strokeColor={getProgressColor()}
          showInfo={false}
          size="small"
        />
      </div>

      <div style={{ 
        marginTop: 12, 
        fontSize: '12px', 
        color: '#999',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <span>
          {timestamp ? new Date(timestamp).toLocaleTimeString() : '无数据'}
        </span>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <div 
            className={`status-indicator status-${status}`}
            style={{ backgroundColor: statusColor }}
          />
          <span>{isConnected ? '已连接' : '断开'}</span>
        </div>
      </div>
    </Card>
  );
};

export default SensorCard;
