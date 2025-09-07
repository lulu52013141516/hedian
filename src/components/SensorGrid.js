import React from 'react';
import { Row, Col } from 'antd';
import SensorCard from './SensorCard';
import { SENSOR_TYPES } from '../utils/sensorTypes';

const SensorGrid = ({ sensorData, connections }) => {
  return (
    <Row gutter={[16, 16]}>
      {Object.keys(SENSOR_TYPES).map(sensorType => {
        const data = sensorData[sensorType];
        const isConnected = connections[sensorType] || false;
        
        return (
          <Col xs={24} sm={12} md={8} lg={6} xl={4} key={sensorType}>
            <SensorCard
              sensorType={sensorType}
              value={data?.value || 0}
              timestamp={data?.timestamp}
              isConnected={isConnected}
            />
          </Col>
        );
      })}
    </Row>
  );
};

export default SensorGrid;
