import React, { useState, useEffect, useCallback } from 'react';
import { Layout, Tabs, Row, Col, message, Space, Tag } from 'antd';
import { 
  DashboardOutlined, 
  AlertOutlined, 
  PlayCircleOutlined,
  VideoCameraOutlined,
  SafetyOutlined
} from '@ant-design/icons';
import SensorGrid from './components/SensorGrid';
import BluetoothManager from './components/BluetoothManager';
import AlertPanel from './components/AlertPanel';
import VoiceControl from './components/VoiceControl';
import IntrusionDetection from './components/IntrusionDetection';
import { SENSOR_TYPES } from './utils/sensorTypes';
import bluetoothService from './services/bluetoothService';
import alertService from './services/alertService';
import speechService from './services/speechService';
import opencvService from './services/opencvService';

const { Header, Content, Footer } = Layout;
const { TabPane } = Tabs;

function App() {
  const [sensorData, setSensorData] = useState({});
  const [bluetoothConnections, setBluetoothConnections] = useState({});
  const [systemStatus, setSystemStatus] = useState('normal');
  const [activeAlerts, setActiveAlerts] = useState(0);
  const [peopleCount, setPeopleCount] = useState(0);

  const handleNewAlert = useCallback((alert) => {
    setActiveAlerts(alertService.getActiveAlerts().length);
    updateSystemStatus();
  }, []);

  const initializeServices = useCallback(() => {
    // 设置蓝牙数据回调
    bluetoothService.setDataCallback(handleBluetoothData);
    bluetoothService.setConnectionCallback(handleBluetoothConnection);

    // 设置报警回调
    alertService.setAlertCallback(handleNewAlert);

    // 设置语音控制回调
    speechService.setCommandCallback(handleVoiceCommand);

    // 设置入侵检测回调
    opencvService.setIntrusionCallback(handleIntrusionDetected);
    opencvService.setPeopleCountCallback(handlePeopleCountChanged);
  }, [handleNewAlert]);

  useEffect(() => {
    initializeServices();
    const cleanup = startDataSimulation();
    
    return () => {
      cleanupServices();
      if (cleanup) cleanup();
    };
  }, [initializeServices]);

  const cleanupServices = () => {
    bluetoothService.cleanup();
    speechService.cleanup();
    opencvService.cleanup();
  };

  const handleBluetoothData = (deviceId, data) => {
    if (data.sensorType !== undefined) {
      const sensorType = Object.keys(SENSOR_TYPES)[data.sensorType];
      if (sensorType) {
        setSensorData(prev => ({
          ...prev,
          [sensorType]: {
            value: data.value,
            timestamp: data.timestamp
          }
        }));

        // 检查是否需要报警
        const config = SENSOR_TYPES[sensorType];
        alertService.checkSensorValue(
          sensorType,
          config.name,
          data.value,
          {
            normal: config.normalRange,
            warning: config.warningRange,
            critical: config.criticalRange
          }
        );
      }
    }
  };

  const handleBluetoothConnection = (deviceId, connected) => {
    setBluetoothConnections(prev => ({
      ...prev,
      [deviceId]: connected
    }));
  };


  const handleVoiceCommand = (command, transcript, result) => {
    switch (command) {
      case 'sensor_query':
        message.info('正在查询传感器数据...');
        break;
      case 'alert_query':
        message.info('正在查询报警信息...');
        break;
      case 'system_status':
        message.info('系统状态正常');
        break;
      case 'emergency_stop':
        message.error('执行紧急停止程序');
        break;
      default:
        break;
    }
  };

  const handleIntrusionDetected = (intrusion) => {
    // 创建入侵报警
    alertService.createAlert(
      'INTRUSION',
      '入侵检测',
      intrusion.peopleCount,
      { min: 0, max: intrusion.maxAllowed },
      intrusion.severity === 'critical' ? 'CRITICAL' : 'WARNING',
      `检测到 ${intrusion.peopleCount} 人入侵，超出限制 ${intrusion.maxAllowed} 人`,
      '监控区域'
    );
  };

  const handlePeopleCountChanged = (count) => {
    setPeopleCount(count);
  };

  const updateSystemStatus = () => {
    const alerts = alertService.getActiveAlerts();
    const criticalAlerts = alerts.filter(alert => alert.level === 'CRITICAL');
    const warningAlerts = alerts.filter(alert => alert.level === 'WARNING');

    if (criticalAlerts.length > 0) {
      setSystemStatus('critical');
    } else if (warningAlerts.length > 0) {
      setSystemStatus('warning');
    } else {
      setSystemStatus('normal');
    }
  };

  // 模拟传感器数据（用于演示）
  const startDataSimulation = () => {
    const simulateSensorData = () => {
      const newSensorData = {};
      
      Object.keys(SENSOR_TYPES).forEach(sensorType => {
        const config = SENSOR_TYPES[sensorType];
        const normalMin = config.normalRange.min;
        const normalMax = config.normalRange.max;
        
        // 生成随机值，偶尔超出正常范围
        let value;
        if (Math.random() < 0.1) { // 10% 概率超出正常范围
          if (Math.random() < 0.5) {
            value = normalMin - Math.random() * (normalMin * 0.2);
          } else {
            value = normalMax + Math.random() * (normalMax * 0.2);
          }
        } else {
          value = normalMin + Math.random() * (normalMax - normalMin);
        }

        newSensorData[sensorType] = {
          value: Math.round(value * 100) / 100,
          timestamp: Date.now()
        };
      });

      setSensorData(newSensorData);

      // 检查报警
      Object.keys(newSensorData).forEach(sensorType => {
        const data = newSensorData[sensorType];
        const config = SENSOR_TYPES[sensorType];
        alertService.checkSensorValue(
          sensorType,
          config.name,
          data.value,
          {
            normal: config.normalRange,
            warning: config.warningRange,
            critical: config.criticalRange
          }
        );
      });
    };

    // 每5秒更新一次数据
    const interval = setInterval(simulateSensorData, 5000);
    simulateSensorData(); // 立即执行一次

    return () => clearInterval(interval);
  };

  const getSystemStatusColor = () => {
    switch (systemStatus) {
      case 'critical': return 'red';
      case 'warning': return 'orange';
      default: return 'green';
    }
  };

  const getSystemStatusText = () => {
    switch (systemStatus) {
      case 'critical': return '严重';
      case 'warning': return '警告';
      default: return '正常';
    }
  };

  return (
    <Layout className="monitoring-dashboard" style={{ minHeight: '100vh' }}>
      <Header style={{ 
        background: 'rgba(255, 255, 255, 0.95)', 
        padding: '0 24px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
      }}>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          height: '100%'
        }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <SafetyOutlined style={{ fontSize: '24px', marginRight: 12, color: '#1890ff' }} />
            <h1 style={{ margin: 0, color: '#1890ff' }}>核电站监控系统</h1>
          </div>
          <Space>
            <Tag color={getSystemStatusColor()} style={{ fontSize: '14px', padding: '4px 12px' }}>
              系统状态: {getSystemStatusText()}
            </Tag>
            <Tag color="blue" style={{ fontSize: '14px', padding: '4px 12px' }}>
              当前人数: {peopleCount}
            </Tag>
            <Tag color="red" style={{ fontSize: '14px', padding: '4px 12px' }}>
              活跃报警: {activeAlerts}
            </Tag>
          </Space>
        </div>
      </Header>

      <Content style={{ padding: '24px' }}>
        <Tabs defaultActiveKey="dashboard" size="large">
          <TabPane 
            tab={
              <span>
                <DashboardOutlined />
                监控仪表板
              </span>
            } 
            key="dashboard"
          >
            <Row gutter={[16, 16]}>
              <Col span={24}>
                <SensorGrid 
                  sensorData={sensorData} 
                  connections={bluetoothConnections}
                />
              </Col>
            </Row>
          </TabPane>

          <TabPane 
            tab={
              <span>
                <AlertOutlined />
                报警管理
              </span>
            } 
            key="alerts"
          >
            <AlertPanel />
          </TabPane>

          <TabPane 
            tab={
              <span>
                <PlayCircleOutlined />
                设备连接
              </span>
            } 
            key="bluetooth"
          >
            <BluetoothManager 
              onSensorDataUpdate={handleBluetoothData}
              onConnectionChange={handleBluetoothConnection}
            />
          </TabPane>

          <TabPane 
            tab={
              <span>
                <VideoCameraOutlined />
                入侵检测
              </span>
            } 
            key="intrusion"
          >
            <IntrusionDetection />
          </TabPane>
        </Tabs>
      </Content>

      <Footer style={{ 
        textAlign: 'center', 
        background: 'rgba(255, 255, 255, 0.95)',
        borderTop: '1px solid #f0f0f0'
      }}>
        核电站数字化智能监控系统 ©2024 安全第一
      </Footer>

      {/* 语音控制面板 */}
      <VoiceControl onCommandReceived={handleVoiceCommand} />
    </Layout>
  );
}

export default App;
