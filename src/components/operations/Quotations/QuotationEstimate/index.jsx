import { Button, Card, Col, Divider, Input, InputNumber, Row, Select, Space, Table, Tag, Tooltip, Typography } from "antd";
import { DeleteOutlined, PlusOutlined, SaveOutlined } from "@ant-design/icons";

const { Text } = Typography;
const currency = "COP";
const formatMoney = (amount) => new Intl.NumberFormat("es-CO", {
  style: "currency", currency, maximumFractionDigits: 0, minimumFractionDigits: 0,
}).format(Number(amount || 0));
const numberFormatter = (value) =>
  value === undefined || value === null ? "" : `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const numberParser = (value) => (value ? value.replace(/,/g, "") : "");

function QuotationEstimate({
  quotation, operationsCatalog, employees, lineItems, discountTotal, taxRate, changeSummary,
  totals, saving, onDiscountChange, onTaxRateChange, onChangeSummaryChange,
  onAddLineItem, onUpdateLineItem, onRemoveLineItem, onSave,
}) {
  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} xl={17}>
        <Card bordered={false} className="shadow-sm rounded-xl" title="Operaciones de Reparación"
          extra={
            <Space>
              {operationsCatalog.length > 0 && (
                <Select placeholder="Agregar del catálogo..." className="w-56"
                  onSelect={(operationId) => {
                    const operation = operationsCatalog.find((item) => item._id === operationId);
                    if (operation) onAddLineItem(operation);
                  }}
                  options={operationsCatalog.map((operation) => ({
                    value: operation._id, label: `[${operation.specialty}] ${operation.name}`,
                  }))} />
              )}
              <Button icon={<PlusOutlined />} onClick={() => onAddLineItem()}>Agregar Línea</Button>
            </Space>
          }>
          <Table rowKey={(_, index) => index} dataSource={lineItems} pagination={false}
            size="small" scroll={{ x: 1168 }} columns={[
              {
                title: "Operación", width: 240,
                render: (_, row, index) => <Input value={row.description} placeholder="Descripción de la operación"
                  onChange={(event) => onUpdateLineItem(index, "description", event.target.value)} />,
              },
              {
                title: "Especialidad", width: 135,
                render: (_, row, index) => <Select value={row.specialty} className="w-full"
                  onChange={(value) => onUpdateLineItem(index, "specialty", value)} options={[
                    { value: "bodywork", label: "Latonería" }, { value: "paint", label: "Pintura" },
                    { value: "mechanical", label: "Mecánica" }, { value: "electrical", label: "Eléctrica" },
                    { value: "calibration", label: "Calibración" },
                  ]} />,
              },
              {
                title: "Empleado", width: 165,
                render: (_, row, index) => <Select value={row.employee?._id || row.employee} className="w-full"
                  allowClear showSearch optionFilterProp="label" placeholder="Sin asignar"
                  onChange={(value) => onUpdateLineItem(index, "employee", value)}
                  options={employees.map((employee) => ({ value: employee._id, label: employee.name }))} />,
              },
              {
                title: "Fuente", width: 105,
                render: (_, row) => {
                  const source = row.timeSource || (row.operation ? "catalog" : "manual");
                  const meta = source === "ai_gemini"
                    ? { color: "purple", label: "IA Gemini" }
                    : source === "catalog"
                      ? { color: "blue", label: "Catálogo" }
                      : { color: "default", label: "Manual" };
                  const tag = <Tag color={meta.color}>{meta.label}</Tag>;
                  return row.rationale ? <Tooltip title={row.rationale}>{tag}</Tooltip> : tag;
                },
              },
              {
                title: "Horas", width: 85,
                render: (_, row, index) => <InputNumber min={0} step={0.5} className="w-full"
                  value={row.hours} onChange={(value) => onUpdateLineItem(index, "hours", value || 0)} />,
              },
              {
                title: `Tarifa (${currency}/h)`, width: 130,
                render: (_, row, index) => <InputNumber min={0} className="w-full" formatter={numberFormatter}
                  parser={numberParser} value={row.hourlyRate}
                  onChange={(value) => onUpdateLineItem(index, "hourlyRate", value || 0)} />,
              },
              {
                title: `Repuestos (${currency})`, width: 135,
                render: (_, row, index) => <InputNumber min={0} className="w-full" formatter={numberFormatter}
                  parser={numberParser} value={row.partsTotal}
                  onChange={(value) => onUpdateLineItem(index, "partsTotal", value || 0)} />,
              },
              {
                title: "Total Línea", width: 125, align: "right",
                render: (_, row) => <Text strong>{formatMoney(
                  Number(row.hours || 0) * Number(row.hourlyRate || 0) + Number(row.partsTotal || 0) +
                  Number(row.materialsTotal || 0) + Number(row.externalTotal || 0)
                )}</Text>,
              },
              {
                title: "", width: 48, fixed: "right",
                render: (_, __, index) => <Button danger type="text" icon={<DeleteOutlined />}
                  onClick={() => onRemoveLineItem(index)} />,
              },
            ]} />
        </Card>
      </Col>
      <Col xs={24} xl={7}>
        <Card title="Desglose de Costos" bordered={false} className="shadow-sm rounded-xl space-y-3">
          <div className="flex justify-between text-sm"><Text type="secondary">Mano de Obra</Text><Text>{formatMoney(totals.subtotalLabor)}</Text></div>
          <div className="flex justify-between text-sm"><Text type="secondary">Repuestos</Text><Text>{formatMoney(totals.subtotalParts)}</Text></div>
          <div className="flex justify-between text-sm"><Text type="secondary">Materiales</Text><Text>{formatMoney(totals.subtotalMaterials)}</Text></div>
          <div className="flex justify-between text-sm items-center">
            <Text type="secondary">Descuento ({currency})</Text>
            <InputNumber min={0} size="small" formatter={numberFormatter} parser={numberParser}
              value={discountTotal} onChange={(value) => onDiscountChange(value || 0)} />
          </div>
          <div className="flex justify-between text-sm items-center">
            <Text type="secondary">Impuesto</Text>
            <InputNumber min={0} max={1} step={0.01} size="small" value={taxRate}
              onChange={(value) => onTaxRateChange(value || 0)} />
          </div>
          <div className="flex justify-between text-sm"><Text type="secondary">IVA / Impuesto</Text><Text>{formatMoney(totals.taxTotal)}</Text></div>
          <Divider className="!my-2" />
          <div className="flex justify-between text-lg font-bold">
            <span>Total General ({currency})</span><span>{formatMoney(totals.grandTotal)}</span>
          </div>
          <Input placeholder="Resumen de revisión (opcional)" value={changeSummary}
            onChange={(event) => onChangeSummaryChange(event.target.value)} />
          <Button type="primary" block icon={<SaveOutlined />} loading={saving} onClick={onSave}>
            Guardar Revisión (v{(quotation.currentRevision || 0) + 1})
          </Button>
        </Card>
      </Col>
    </Row>
  );
}

export default QuotationEstimate;