import { Card, Col, Descriptions, Row } from "antd";

function QuotationOverview({ quotation }) {
  const vehicle = quotation.vehicleSnapshot || {};

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={12}>
        <Card title="Información del Cliente" bordered={false} className="shadow-sm rounded-xl">
          <Descriptions column={1} size="small">
            <Descriptions.Item label="Nombre">
              {quotation.client?.name} {quotation.client?.surname} {quotation.client?.lastname}
            </Descriptions.Item>
            <Descriptions.Item label="Teléfono">{quotation.client?.telephone_number || "—"}</Descriptions.Item>
            <Descriptions.Item label="Correo">{quotation.client?.email || "—"}</Descriptions.Item>
          </Descriptions>
        </Card>
      </Col>
      <Col xs={24} lg={12}>
        <Card title="Snapshot del Vehículo" bordered={false} className="shadow-sm rounded-xl">
          <Descriptions column={2} size="small">
            <Descriptions.Item label="Marca">{vehicle.brand}</Descriptions.Item>
            <Descriptions.Item label="Modelo">{vehicle.model}</Descriptions.Item>
            <Descriptions.Item label="Año">{vehicle.year}</Descriptions.Item>
            <Descriptions.Item label="Placa">{vehicle.plate}</Descriptions.Item>
            <Descriptions.Item label="Versión">{vehicle.trim || "—"}</Descriptions.Item>
            <Descriptions.Item label="Código Pintura">{vehicle.paintCode || "—"}</Descriptions.Item>
            <Descriptions.Item label="VIN" span={2}>{vehicle.vin || "—"}</Descriptions.Item>
          </Descriptions>
        </Card>
      </Col>
    </Row>
  );
}

export default QuotationOverview;