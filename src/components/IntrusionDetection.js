import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Card, Button, Space, Tag, Statistic, Row, Col, Slider, InputNumber, message, List, Badge } from 'antd';
import { 
  VideoCameraOutlined, 
  StopOutlined, 
  PlayCircleOutlined,
  UserOutlined,
  ExclamationCircleOutlined,
  SettingOutlined
} from '@ant-design/icons';
import opencvService from '../services/opencvService';
import moment from 'moment';

const IntrusionDetection = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [peopleCount, setPeopleCount] = useState(0);
  const [maxPeopleCount, setMaxPeopleCount] = useState(5);
  const [detectionHistory, setDetectionHistory] = useState([]);
  const [detectionStats, setDetectionStats] = useState({});
  const [minContourArea, setMinContourArea] = useState(1000);
  const [detectionThreshold, setDetectionThreshold] = useState(0.3);

  const setupCallbacks = useCallback(() => {
    // 设置入侵检测回调
    opencvService.setIntrusionCallback((intrusion) => {
      setDetectionHistory(prev => [intrusion, ...prev.slice(0, 49)]); // 保留最近50条
      updateStats();
      
      // 根据严重程度显示不同的消息
      if (intrusion.severity === 'critical') {
        message.error(`严重入侵警告！检测到 ${intrusion.peopleCount} 人，超出限制 ${intrusion.maxAllowed} 人`);
      } else {
        message.warning(`入侵警告！检测到 ${intrusion.peopleCount} 人，超出限制 ${intrusion.maxAllowed} 人`);
      }
    });

    // 设置人数变化回调
    opencvService.setPeopleCountCallback((count) => {
      setPeopleCount(count);
    });
  }, []);

  const initializeOpenCV = useCallback(async () => {
    try {
      await opencvService.init();
      setIsInitialized(true);
      setupCallbacks();
      message.success('OpenCV初始化成功');
    } catch (error) {
      message.error('OpenCV初始化失败: ' + error.message);
      console.error(error);
    }
  }, [setupCallbacks]);

  useEffect(() => {
    initializeOpenCV();
    
    return () => {
      opencvService.cleanup();
    };
  }, [initializeOpenCV]);


  const updateStats = () => {
    setDetectionStats(opencvService.getDetectionStats());
  };

  const startDetection = async () => {
    if (!isInitialized) {
      message.error('OpenCV未初始化');
      return;
    }

    try {
      await opencvService.setupVideo(videoRef.current, canvasRef.current);
      opencvService.setMaxPeopleCount(maxPeopleCount);
      opencvService.setMinContourArea(minContourArea);
      opencvService.setDetectionThreshold(detectionThreshold);
      
      opencvService.startDetection();
      setIsDetecting(true);
      message.success('入侵检测已启动');
    } catch (error) {
      message.error('启动检测失败: ' + error.message);
      console.error(error);
    }
  };

  const stopDetection = () => {
    opencvService.stopDetection();
    setIsDetecting(false);
    message.info('入侵检测已停止');
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critical': return 'red';
      case 'warning': return 'orange';
      default: return 'blue';
    }
  };

  const getSeverityText = (severity) => {
    switch (severity) {
      case 'critical': return '严重';
      case 'warning': return '警告';
      default: return '信息';
    }
  };

  return (
    <div>
      {/* 统计信息 */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}>
          <Card size="small">
            <Statistic
              title="当前人数"
              value={peopleCount}
              prefix={<UserOutlined />}
              valueStyle={{ color: peopleCount > maxPeopleCount ? '#f5222d' : '#52c41a' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic
              title="最大限制"
              value={maxPeopleCount}
              prefix={<UserOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic
              title="今日检测"
              value={detectionStats.recentDetections || 0}
              prefix={<ExclamationCircleOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic
              title="平均人数"
              value={Math.round(detectionStats.averagePeopleCount || 0)}
              prefix={<UserOutlined />}
            />
          </Card>
        </Col>
      </Row>

      {/* 视频监控区域 */}
      <Row gutter={16}>
        <Col span={16}>
          <Card
            title={
              <Space>
                <VideoCameraOutlined />
                实时监控
                <Tag color={isDetecting ? 'green' : 'default'}>
                  {isDetecting ? '检测中' : '已停止'}
                </Tag>
              </Space>
            }
            extra={
              <Space>
                <Button
                  type="primary"
                  icon={<PlayCircleOutlined />}
                  onClick={startDetection}
                  disabled={!isInitialized || isDetecting}
                >
                  开始检测
                </Button>
                <Button
                  icon={<StopOutlined />}
                  onClick={stopDetection}
                  disabled={!isDetecting}
                >
                  停止检测
                </Button>
              </Space>
            }
          >
            <div style={{ position: 'relative', textAlign: 'center' }}>
              <video
                ref={videoRef}
                style={{ 
                  width: '100%', 
                  maxWidth: '640px', 
                  height: 'auto',
                  display: isDetecting ? 'block' : 'none'
                }}
                muted
              />
              <canvas
                ref={canvasRef}
                style={{ 
                  width: '100%', 
                  maxWidth: '640px', 
                  height: 'auto',
                  display: isDetecting ? 'block' : 'none',
                  position: 'absolute',
                  top: 0,
                  left: '50%',
                  transform: 'translateX(-50%)'
                }}
              />
              {!isDetecting && (
                <div style={{ 
                  width: '100%', 
                  height: '360px', 
                  background: '#f5f5f5', 
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '8px'
                }}>
                  <div style={{ textAlign: 'center', color: '#666' }}>
                    <VideoCameraOutlined style={{ fontSize: '48px', marginBottom: 16 }} />
                    <p>点击"开始检测"启动入侵检测</p>
                  </div>
                </div>
              )}
            </div>
          </Card>
        </Col>

        <Col span={8}>
          {/* 检测设置 */}
          <Card
            title={
              <Space>
                <SettingOutlined />
                检测设置
              </Space>
            }
            size="small"
            style={{ marginBottom: 16 }}
          >
            <div style={{ marginBottom: 16 }}>
              <label>最大允许人数:</label>
              <InputNumber
                min={1}
                max={50}
                value={maxPeopleCount}
                onChange={setMaxPeopleCount}
                style={{ width: '100%', marginTop: 4 }}
              />
            </div>

            <div style={{ marginBottom: 16 }}>
              <label>最小轮廓面积: {minContourArea}</label>
              <Slider
                min={500}
                max={5000}
                step={100}
                value={minContourArea}
                onChange={setMinContourArea}
                style={{ marginTop: 4 }}
              />
            </div>

            <div style={{ marginBottom: 16 }}>
              <label>检测阈值: {detectionThreshold}</label>
              <Slider
                min={0.1}
                max={1.0}
                step={0.1}
                value={detectionThreshold}
                onChange={setDetectionThreshold}
                style={{ marginTop: 4 }}
              />
            </div>
          </Card>

          {/* 检测历史 */}
          <Card
            title={
              <Space>
                <Badge count={detectionHistory.length} showZero>
                  <ExclamationCircleOutlined />
                  检测历史
                </Badge>
              </Space>
            }
            size="small"
          >
            {detectionHistory.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '20px 0', color: '#666' }}>
                <ExclamationCircleOutlined style={{ fontSize: '32px', marginBottom: 8 }} />
                <p>暂无检测记录</p>
              </div>
            ) : (
              <List
                size="small"
                dataSource={detectionHistory.slice(0, 10)}
                renderItem={item => (
                  <List.Item>
                    <div style={{ width: '100%' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Space>
                          <UserOutlined />
                          <span>{item.peopleCount} 人</span>
                          <Tag color={getSeverityColor(item.severity)} size="small">
                            {getSeverityText(item.severity)}
                          </Tag>
                        </Space>
                        <span style={{ fontSize: '12px', color: '#666' }}>
                          {moment(item.timestamp).format('HH:mm:ss')}
                        </span>
                      </div>
                      <div style={{ fontSize: '11px', color: '#999', marginTop: 2 }}>
                        超出限制 {item.maxAllowed} 人
                      </div>
                    </div>
                  </List.Item>
                )}
              />
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default IntrusionDetection;
