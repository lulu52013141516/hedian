import React, { useState, useEffect, useCallback } from 'react';
import { Card, Button, List, Tag, Space, message, Progress } from 'antd';
import { PlayCircleOutlined, DisconnectOutlined, ReloadOutlined } from '@ant-design/icons';
import bluetoothService from '../services/bluetoothService';

const BluetoothManager = ({ onSensorDataUpdate, onConnectionChange }) => {
  const [devices, setDevices] = useState([]);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState({});

  const handleSensorData = useCallback((deviceId, characteristicUuid, data) => {
    if (onSensorDataUpdate) {
      onSensorDataUpdate(deviceId, data);
    }
  }, [onSensorDataUpdate]);

  const handleConnectionChange = useCallback((deviceId, connected) => {
    setConnectionStatus(prev => ({
      ...prev,
      [deviceId]: connected
    }));

    if (onConnectionChange) {
      onConnectionChange(deviceId, connected);
    }
  }, [onConnectionChange]);

  useEffect(() => {
    setIsSupported(bluetoothService.isBluetoothSupported());
    
    // 设置回调函数
    bluetoothService.setDataCallback(handleSensorData);
    bluetoothService.setConnectionCallback(handleConnectionChange);

    // 更新设备列表
    updateDeviceList();

    return () => {
      bluetoothService.cleanup();
    };
  }, [handleSensorData, handleConnectionChange]);

  const updateDeviceList = () => {
    const connectedDevices = bluetoothService.getConnectedDevices();
    setDevices(connectedDevices);
  };

  const connectDevice = async () => {
    if (!isSupported) {
      message.error('您的浏览器不支持Web Bluetooth API');
      return;
    }

    setIsConnecting(true);
    try {
      const device = await bluetoothService.requestDevice();
      await bluetoothService.connectDevice(device);
      
      message.success(`成功连接到设备: ${device.name || '未知设备'}`);
      updateDeviceList();
    } catch (error) {
      if (error.name === 'NotFoundError') {
        message.info('未找到蓝牙设备');
      } else if (error.name === 'SecurityError') {
        message.error('蓝牙访问被拒绝');
      } else {
        message.error(`连接失败: ${error.message}`);
      }
    } finally {
      setIsConnecting(false);
    }
  };

  const disconnectDevice = async (deviceId) => {
    try {
      await bluetoothService.disconnectDevice(deviceId);
      message.success('设备已断开连接');
      updateDeviceList();
    } catch (error) {
      message.error(`断开连接失败: ${error.message}`);
    }
  };

  const refreshDevices = () => {
    updateDeviceList();
    message.success('设备列表已刷新');
  };

  if (!isSupported) {
    return (
      <Card title="蓝牙连接管理" style={{ marginBottom: 16 }}>
        <div style={{ textAlign: 'center', padding: '20px 0' }}>
          <PlayCircleOutlined style={{ fontSize: '48px', color: '#ccc', marginBottom: 16 }} />
          <p>您的浏览器不支持Web Bluetooth API</p>
          <p style={{ color: '#666', fontSize: '12px' }}>
            请使用Chrome、Edge或其他支持Web Bluetooth的浏览器
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card 
      title={
        <Space>
          <PlayCircleOutlined />
          蓝牙连接管理
          <Button 
            type="text" 
            icon={<ReloadOutlined />} 
            onClick={refreshDevices}
            size="small"
          />
        </Space>
      }
      style={{ marginBottom: 16 }}
      extra={
        <Button 
          type="primary" 
          icon={<PlayCircleOutlined />}
          onClick={connectDevice}
          loading={isConnecting}
        >
          连接设备
        </Button>
      }
    >
      {isConnecting && (
        <div style={{ marginBottom: 16 }}>
          <Progress percent={50} status="active" />
          <p style={{ textAlign: 'center', marginTop: 8 }}>正在连接设备...</p>
        </div>
      )}

      {devices.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '20px 0', color: '#666' }}>
          <PlayCircleOutlined style={{ fontSize: '32px', marginBottom: 8 }} />
          <p>暂无已连接的设备</p>
          <p style={{ fontSize: '12px' }}>点击"连接设备"按钮开始扫描</p>
        </div>
      ) : (
        <List
          dataSource={devices}
          renderItem={device => (
            <List.Item
              actions={[
                <Button
                  type="text"
                  danger
                  icon={<DisconnectOutlined />}
                  onClick={() => disconnectDevice(device.id)}
                >
                  断开
                </Button>
              ]}
            >
              <List.Item.Meta
                avatar={<PlayCircleOutlined style={{ fontSize: '20px' }} />}
                title={
                  <Space>
                    {device.name}
                    <Tag color={connectionStatus[device.id] ? 'green' : 'red'}>
                      {connectionStatus[device.id] ? '已连接' : '已断开'}
                    </Tag>
                  </Space>
                }
                description={`设备ID: ${device.id.slice(0, 8)}...`}
              />
            </List.Item>
          )}
        />
      )}

      <div style={{ marginTop: 16, padding: '12px', background: '#f5f5f5', borderRadius: '6px' }}>
        <p style={{ margin: 0, fontSize: '12px', color: '#666' }}>
          <strong>使用说明：</strong>
        </p>
        <ul style={{ margin: '8px 0 0 0', fontSize: '12px', color: '#666' }}>
          <li>确保传感器设备已开启蓝牙并处于可发现状态</li>
          <li>点击"连接设备"按钮开始扫描附近的蓝牙设备</li>
          <li>选择对应的传感器设备进行连接</li>
          <li>连接成功后，系统将自动接收传感器数据</li>
        </ul>
      </div>
    </Card>
  );
};

export default BluetoothManager;
