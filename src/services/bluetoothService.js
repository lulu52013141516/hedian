// Web Bluetooth API 服务
class BluetoothService {
  constructor() {
    this.devices = new Map();
    this.characteristics = new Map();
    this.isSupported = 'bluetooth' in navigator;
    this.onDataReceived = null;
    this.onConnectionChange = null;
  }

  // 检查浏览器支持
  isBluetoothSupported() {
    return this.isSupported;
  }

  // 请求蓝牙设备
  async requestDevice() {
    if (!this.isSupported) {
      throw new Error('此浏览器不支持Web Bluetooth API');
    }

    try {
      const device = await navigator.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: [
          'battery_service',
          'device_information',
          'environmental_sensing',
          'generic_access',
          'generic_attribute'
        ]
      });

      device.addEventListener('gattserverdisconnected', () => {
        this.handleDisconnection(device);
      });

      return device;
    } catch (error) {
      console.error('请求蓝牙设备失败:', error);
      throw error;
    }
  }

  // 连接设备
  async connectDevice(device) {
    try {
      if (!device.gatt.connected) {
        await device.gatt.connect();
      }

      const server = device.gatt;
      const services = await server.getPrimaryServices();

      // 存储设备信息
      this.devices.set(device.id, {
        device,
        server,
        services,
        connected: true,
        lastSeen: Date.now()
      });

      // 设置通知监听
      await this.setupNotifications(device, services);

      if (this.onConnectionChange) {
        this.onConnectionChange(device.id, true);
      }

      return true;
    } catch (error) {
      console.error('连接设备失败:', error);
      this.devices.set(device.id, { ...this.devices.get(device.id), connected: false });
      throw error;
    }
  }

  // 设置通知监听
  async setupNotifications(device, services) {
    for (const service of services) {
      try {
        const characteristics = await service.getCharacteristics();
        
        for (const characteristic of characteristics) {
          if (characteristic.properties.notify || characteristic.properties.indicate) {
            await characteristic.startNotifications();
            
            characteristic.addEventListener('characteristicvaluechanged', (event) => {
              this.handleDataReceived(device.id, characteristic.uuid, event.target.value);
            });

            this.characteristics.set(`${device.id}-${characteristic.uuid}`, characteristic);
          }
        }
      } catch (error) {
        console.warn(`设置服务 ${service.uuid} 通知失败:`, error);
      }
    }
  }

  // 处理接收到的数据
  handleDataReceived(deviceId, characteristicUuid, dataView) {
    try {
      // 解析传感器数据
      const data = this.parseSensorData(dataView);
      
      if (this.onDataReceived) {
        this.onDataReceived(deviceId, characteristicUuid, data);
      }
    } catch (error) {
      console.error('解析传感器数据失败:', error);
    }
  }

  // 解析传感器数据
  parseSensorData(dataView) {
    const data = {};
    const buffer = new Uint8Array(dataView.buffer);
    
    // 根据数据格式解析不同类型的传感器数据
    // 这里假设数据格式为: [传感器类型(1字节), 数值(4字节), 时间戳(4字节)]
    if (buffer.length >= 9) {
      const sensorType = buffer[0];
      const value = new DataView(buffer.buffer, 1, 4).getFloat32(0, true);
      const timestamp = new DataView(buffer.buffer, 5, 4).getUint32(0, true);
      
      data.sensorType = sensorType;
      data.value = value;
      data.timestamp = timestamp;
    }
    
    return data;
  }

  // 处理设备断开连接
  handleDisconnection(device) {
    const deviceInfo = this.devices.get(device.id);
    if (deviceInfo) {
      this.devices.set(device.id, { ...deviceInfo, connected: false });
      
      if (this.onConnectionChange) {
        this.onConnectionChange(device.id, false);
      }
    }
  }

  // 断开设备连接
  async disconnectDevice(deviceId) {
    const deviceInfo = this.devices.get(deviceId);
    if (deviceInfo && deviceInfo.device.gatt.connected) {
      deviceInfo.device.gatt.disconnect();
    }
  }

  // 获取已连接的设备列表
  getConnectedDevices() {
    const connectedDevices = [];
    for (const [deviceId, deviceInfo] of this.devices) {
      if (deviceInfo.connected) {
        connectedDevices.push({
          id: deviceId,
          name: deviceInfo.device.name || '未知设备',
          lastSeen: deviceInfo.lastSeen
        });
      }
    }
    return connectedDevices;
  }

  // 发送命令到设备
  async sendCommand(deviceId, characteristicUuid, command) {
    const characteristic = this.characteristics.get(`${deviceId}-${characteristicUuid}`);
    if (characteristic && characteristic.properties.write) {
      const encoder = new TextEncoder();
      const data = encoder.encode(JSON.stringify(command));
      await characteristic.writeValue(data);
      return true;
    }
    return false;
  }

  // 设置数据接收回调
  setDataCallback(callback) {
    this.onDataReceived = callback;
  }

  // 设置连接状态变化回调
  setConnectionCallback(callback) {
    this.onConnectionChange = callback;
  }

  // 清理资源
  cleanup() {
    for (const [, deviceInfo] of this.devices) {
      if (deviceInfo.device.gatt.connected) {
        deviceInfo.device.gatt.disconnect();
      }
    }
    this.devices.clear();
    this.characteristics.clear();
  }
}

// 创建单例实例
const bluetoothService = new BluetoothService();
export default bluetoothService;
