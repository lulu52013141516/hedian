import React, { useState, useEffect, useCallback } from 'react';
import { Card, List, Tag, Button, Space, Modal, Statistic, Row, Col, Badge } from 'antd';
import { 
  ExclamationCircleOutlined, 
  CheckCircleOutlined, 
  ClockCircleOutlined,
  BellOutlined,
  ClearOutlined
} from '@ant-design/icons';
import alertService from '../services/alertService';
import moment from 'moment';

const AlertPanel = () => {
  const [alerts, setAlerts] = useState([]);
  const [alertStats, setAlertStats] = useState({});
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);

  const handleNewAlert = useCallback((alert) => {
    updateAlerts();
    updateStats();
  }, []);

  useEffect(() => {
    // 设置报警回调
    alertService.setAlertCallback(handleNewAlert);
    
    // 初始化数据
    updateAlerts();
    updateStats();

    // 定期更新
    const interval = setInterval(() => {
      updateAlerts();
      updateStats();
    }, 1000);

    return () => clearInterval(interval);
  }, [handleNewAlert]);

  const updateAlerts = () => {
    setAlerts(alertService.getAllAlerts().slice(0, 20)); // 只显示最近20条
  };

  const updateStats = () => {
    setAlertStats(alertService.getAlertStatistics());
  };

  const getAlertIcon = (level) => {
    switch (level) {
      case 'CRITICAL':
      case 'EMERGENCY':
        return <ExclamationCircleOutlined style={{ color: '#f5222d' }} />;
      case 'WARNING':
        return <ExclamationCircleOutlined style={{ color: '#faad14' }} />;
      case 'INFO':
        return <BellOutlined style={{ color: '#1890ff' }} />;
      default:
        return <BellOutlined />;
    }
  };

  const getStatusTag = (status) => {
    const statusConfig = {
      active: { color: 'red', text: '活跃' },
      acknowledged: { color: 'orange', text: '已确认' },
      resolved: { color: 'green', text: '已解决' }
    };
    
    const config = statusConfig[status] || { color: 'default', text: '未知' };
    return <Tag color={config.color}>{config.text}</Tag>;
  };

  const handleAcknowledge = (alertId) => {
    alertService.acknowledgeAlert(alertId, '当前用户');
    updateAlerts();
    updateStats();
  };

  const handleResolve = (alertId) => {
    alertService.resolveAlert(alertId, '当前用户');
    updateAlerts();
    updateStats();
  };

  const handleClearAll = () => {
    Modal.confirm({
      title: '确认清除所有报警？',
      content: '此操作将清除所有已解决的报警记录，无法恢复。',
      onOk() {
        alertService.clearResolvedAlerts();
        updateAlerts();
        updateStats();
      },
    });
  };

  const showAlertDetail = (alert) => {
    setSelectedAlert(alert);
    setModalVisible(true);
  };

  return (
    <div>
      {/* 报警统计 */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}>
          <Card size="small">
            <Statistic
              title="总报警数"
              value={alertStats.total || 0}
              prefix={<BellOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic
              title="活跃报警"
              value={alertStats.active || 0}
              valueStyle={{ color: '#f5222d' }}
              prefix={<ExclamationCircleOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic
              title="已确认"
              value={alertStats.acknowledged || 0}
              valueStyle={{ color: '#faad14' }}
              prefix={<ClockCircleOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic
              title="已解决"
              value={alertStats.resolved || 0}
              valueStyle={{ color: '#52c41a' }}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
      </Row>

      {/* 报警列表 */}
      <Card
        title={
          <Space>
            <Badge count={alertStats.active || 0} showZero>
              <BellOutlined />
              报警列表
            </Badge>
            <Button 
              type="text" 
              icon={<ClearOutlined />} 
              onClick={handleClearAll}
              size="small"
            >
              清除已解决
            </Button>
          </Space>
        }
        size="small"
      >
        {alerts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: '#666' }}>
            <CheckCircleOutlined style={{ fontSize: '48px', marginBottom: 16 }} />
            <p>暂无报警信息</p>
            <p style={{ fontSize: '12px' }}>系统运行正常</p>
          </div>
        ) : (
          <List
            dataSource={alerts}
            renderItem={alert => (
              <List.Item
                actions={[
                  alert.status === 'active' && (
                    <Button
                      type="link"
                      size="small"
                      onClick={() => handleAcknowledge(alert.id)}
                    >
                      确认
                    </Button>
                  ),
                  alert.status !== 'resolved' && (
                    <Button
                      type="link"
                      size="small"
                      onClick={() => handleResolve(alert.id)}
                    >
                      解决
                    </Button>
                  ),
                  <Button
                    type="link"
                    size="small"
                    onClick={() => showAlertDetail(alert)}
                  >
                    详情
                  </Button>
                ]}
              >
                <List.Item.Meta
                  avatar={getAlertIcon(alert.level)}
                  title={
                    <Space>
                      <span>{alert.sensorName}</span>
                      <Tag color={alertService.alertLevels[alert.level]?.color}>
                        {alertService.alertLevels[alert.level]?.name}
                      </Tag>
                      {getStatusTag(alert.status)}
                    </Space>
                  }
                  description={
                    <div>
                      <div>{alert.message}</div>
                      <div style={{ fontSize: '12px', color: '#666', marginTop: 4 }}>
                        <Space>
                          <span>值: {alert.value}</span>
                          <span>位置: {alert.location}</span>
                          <span>时间: {moment(alert.timestamp).format('MM-DD HH:mm:ss')}</span>
                        </Space>
                      </div>
                    </div>
                  }
                />
              </List.Item>
            )}
          />
        )}
      </Card>

      {/* 报警详情模态框 */}
      <Modal
        title="报警详情"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={[
          <Button key="close" onClick={() => setModalVisible(false)}>
            关闭
          </Button>
        ]}
      >
        {selectedAlert && (
          <div>
            <Row gutter={[16, 16]}>
              <Col span={12}>
                <strong>传感器类型:</strong> {selectedAlert.sensorName}
              </Col>
              <Col span={12}>
                <strong>报警级别:</strong> 
                <Tag color={alertService.alertLevels[selectedAlert.level]?.color} style={{ marginLeft: 8 }}>
                  {alertService.alertLevels[selectedAlert.level]?.name}
                </Tag>
              </Col>
              <Col span={12}>
                <strong>当前值:</strong> {selectedAlert.value}
              </Col>
              <Col span={12}>
                <strong>阈值范围:</strong> {selectedAlert.threshold.min} - {selectedAlert.threshold.max}
              </Col>
              <Col span={12}>
                <strong>位置:</strong> {selectedAlert.location}
              </Col>
              <Col span={12}>
                <strong>状态:</strong> {getStatusTag(selectedAlert.status)}
              </Col>
              <Col span={24}>
                <strong>报警信息:</strong> {selectedAlert.message}
              </Col>
              <Col span={12}>
                <strong>发生时间:</strong> {moment(selectedAlert.timestamp).format('YYYY-MM-DD HH:mm:ss')}
              </Col>
              {selectedAlert.acknowledgedAt && (
                <Col span={12}>
                  <strong>确认时间:</strong> {moment(selectedAlert.acknowledgedAt).format('YYYY-MM-DD HH:mm:ss')}
                </Col>
              )}
              {selectedAlert.resolvedAt && (
                <Col span={12}>
                  <strong>解决时间:</strong> {moment(selectedAlert.resolvedAt).format('YYYY-MM-DD HH:mm:ss')}
                </Col>
              )}
            </Row>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AlertPanel;
