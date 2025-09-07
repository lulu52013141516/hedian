import React, { useState, useEffect, useCallback } from 'react';
import { Card, Button, Space, Tag, List, message, Select, Slider } from 'antd';
import { 
  SoundOutlined, 
  AudioOutlined, 
  StopOutlined,
  QuestionCircleOutlined
} from '@ant-design/icons';
import speechService from '../services/speechService';

const VoiceControl = ({ onCommandReceived }) => {
  const [isSupported, setIsSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [status, setStatus] = useState('idle');
  const [commands, setCommands] = useState([]);
  const [language, setLanguage] = useState('zh-CN');
  const [speechRate, setSpeechRate] = useState(1);
  const [speechPitch, setSpeechPitch] = useState(1);
  const [speechVolume, setSpeechVolume] = useState(1);

  const setupCallbacks = useCallback(() => {
    // 设置命令回调
    speechService.setCommandCallback((command, transcript, result) => {
      const newCommand = {
        id: Date.now(),
        timestamp: new Date(),
        command,
        transcript,
        result,
        status: 'success'
      };
      
      setCommands(prev => [newCommand, ...prev.slice(0, 19)]); // 保留最近20条
      
      if (onCommandReceived) {
        onCommandReceived(command, transcript, result);
      }
    });

    // 设置状态回调
    speechService.setStatusCallback((newStatus, error) => {
      setStatus(newStatus);
      
      switch (newStatus) {
        case 'listening':
          setIsListening(true);
          break;
        case 'stopped':
          setIsListening(false);
          break;
        case 'speaking':
          setIsSpeaking(true);
          break;
        case 'speaking_end':
          setIsSpeaking(false);
          break;
        case 'error':
          setIsListening(false);
          message.error(`语音识别错误: ${error}`);
          break;
        default:
          break;
      }
    });
  }, [onCommandReceived]);

  useEffect(() => {
    setIsSupported(speechService.isSupported);
    
    if (speechService.isSupported) {
      try {
        speechService.init();
        setupCallbacks();
      } catch (error) {
        message.error('语音服务初始化失败');
        console.error(error);
      }
    }

    return () => {
      speechService.cleanup();
    };
  }, [setupCallbacks]);

  const handleStartListening = () => {
    try {
      speechService.startListening();
    } catch (error) {
      message.error('启动语音识别失败');
      console.error(error);
    }
  };

  const handleStopListening = () => {
    speechService.stopListening();
  };

  const handleTestSpeech = () => {
    speechService.speak('语音控制系统测试成功', {
      rate: speechRate,
      pitch: speechPitch,
      volume: speechVolume
    });
  };

  const handleLanguageChange = (value) => {
    setLanguage(value);
    speechService.setLanguage(value);
    message.success(`语言已切换为: ${value}`);
  };

  const getStatusColor = () => {
    switch (status) {
      case 'listening': return 'processing';
      case 'speaking': return 'warning';
      case 'error': return 'error';
      default: return 'default';
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'listening': return '正在监听';
      case 'speaking': return '正在播报';
      case 'error': return '错误';
      default: return '待机';
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'listening': return <AudioOutlined spin />;
      case 'speaking': return <SoundOutlined />;
      default: return <AudioOutlined />;
    }
  };

  if (!isSupported) {
    return (
      <Card title="语音控制" style={{ marginBottom: 16 }}>
        <div style={{ textAlign: 'center', padding: '20px 0' }}>
          <AudioOutlined style={{ fontSize: '48px', color: '#ccc', marginBottom: 16 }} />
          <p>您的浏览器不支持语音识别功能</p>
          <p style={{ color: '#666', fontSize: '12px' }}>
            请使用Chrome、Edge或其他支持Web Speech API的浏览器
          </p>
        </div>
      </Card>
    );
  }

  return (
    <div className="voice-control-panel">
      <Card
        title={
          <Space>
            {getStatusIcon()}
            语音控制
            <Tag color={getStatusColor()}>{getStatusText()}</Tag>
          </Space>
        }
        size="small"
        style={{ 
          position: 'fixed',
          bottom: 20,
          right: 20,
          width: 350,
          zIndex: 1000,
          boxShadow: '0 4px 20px rgba(0,0,0,0.15)'
        }}
      >
        {/* 控制按钮 */}
        <Space style={{ marginBottom: 16, width: '100%', justifyContent: 'center' }}>
          <Button
            type="primary"
            icon={<AudioOutlined />}
            onClick={handleStartListening}
            loading={isListening}
            disabled={isSpeaking}
          >
            开始监听
          </Button>
          <Button
            icon={<StopOutlined />}
            onClick={handleStopListening}
            disabled={!isListening}
          >
            停止监听
          </Button>
          <Button
            icon={<SoundOutlined />}
            onClick={handleTestSpeech}
            disabled={isSpeaking}
          >
            测试语音
          </Button>
        </Space>

        {/* 设置面板 */}
        <div style={{ marginBottom: 16 }}>
          <div style={{ marginBottom: 8 }}>
            <label>语言设置:</label>
            <Select
              value={language}
              onChange={handleLanguageChange}
              style={{ width: '100%', marginTop: 4 }}
              size="small"
            >
              {speechService.getSupportedLanguages().map(lang => (
                <Select.Option key={lang.code} value={lang.code}>
                  {lang.name}
                </Select.Option>
              ))}
            </Select>
          </div>

          <div style={{ marginBottom: 8 }}>
            <label>语音速度: {speechRate}</label>
            <Slider
              min={0.5}
              max={2}
              step={0.1}
              value={speechRate}
              onChange={setSpeechRate}
              style={{ marginTop: 4 }}
            />
          </div>

          <div style={{ marginBottom: 8 }}>
            <label>语音音调: {speechPitch}</label>
            <Slider
              min={0.5}
              max={2}
              step={0.1}
              value={speechPitch}
              onChange={setSpeechPitch}
              style={{ marginTop: 4 }}
            />
          </div>

          <div style={{ marginBottom: 8 }}>
            <label>语音音量: {speechVolume}</label>
            <Slider
              min={0}
              max={1}
              step={0.1}
              value={speechVolume}
              onChange={setSpeechVolume}
              style={{ marginTop: 4 }}
            />
          </div>
        </div>

        {/* 命令历史 */}
        {commands.length > 0 && (
          <div>
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginBottom: 8 
            }}>
              <span style={{ fontSize: '12px', fontWeight: 'bold' }}>最近命令:</span>
              <Button
                type="text"
                size="small"
                onClick={() => setCommands([])}
              >
                清除
              </Button>
            </div>
            <List
              size="small"
              dataSource={commands.slice(0, 3)}
              renderItem={item => (
                <List.Item style={{ padding: '4px 0' }}>
                  <div style={{ width: '100%' }}>
                    <div style={{ fontSize: '12px', color: '#666' }}>
                      {item.transcript}
                    </div>
                    <div style={{ fontSize: '10px', color: '#999' }}>
                      {new Date(item.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                </List.Item>
              )}
            />
          </div>
        )}

        {/* 帮助信息 */}
        <div style={{ 
          marginTop: 12, 
          padding: '8px', 
          background: '#f5f5f5', 
          borderRadius: '4px',
          fontSize: '11px',
          color: '#666'
        }}>
          <div style={{ fontWeight: 'bold', marginBottom: 4 }}>
            <QuestionCircleOutlined /> 常用命令:
          </div>
          <div>• "开始监听" - 启动语音控制</div>
          <div>• "查询温度" - 查看温度数据</div>
          <div>• "查询报警" - 查看报警信息</div>
          <div>• "系统状态" - 查看系统状态</div>
        </div>
      </Card>
    </div>
  );
};

export default VoiceControl;
