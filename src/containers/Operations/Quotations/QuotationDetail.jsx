import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Button,
  Card,
  Col,
  Descriptions,
  Divider,
  Empty,
  Input,
  InputNumber,
  Row,
  Select,
  Space,
  Spin,
  Table,
  Tabs,
  Tag,
  Tooltip,
  Typography,
} from "antd";
import {
  ArrowLeftOutlined,
  CheckOutlined,
  DeleteOutlined,
  PlusOutlined,
  PrinterOutlined,
  SaveOutlined,
} from "@ant-design/icons";
import useQuotation, { STATUS_LABELS, NEXT_STATUSES } from "../../../hooks/useQuotation";

const { Title, Text } = Typography;

const formatMoney = (amount) => {
  const num = Number(amount || 0);
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(num);
};

const numberFormatter = (value) =>
  value === undefined || value === null ? "" : `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const numberParser = (value) => (value ? value.replace(/,/g, "") : "");

const QuotationDetail = () => {
  const { quotationId } = useParams();
  const navigate = useNavigate();

  const {
    quotation,
    operationsCatalog,
    loading,
    saving,
    damageItems,
    generalObservations,
    setGeneralObservations,
    lineItems,
    discountTotal,
    setDiscountTotal,
    taxRate,
    setTaxRate,
    changeSummary,
    setChangeSummary,
    totals,
    nextStatuses,
    saveDamageAssessment,
    saveRevision,
    updateStatus,
    addDamageRow,
    updateDamageItem,
    removeDamageItem,
    addLineItem,
    updateLineItem,
    removeLineItem,
  } = useQuotation(quotationId);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Spin size="large" />
      </div>
    );
  }

  if (!quotation) {
    return (
      <div className="p-6">
        <Empty description="Cotización no encontrada" />
      </div>
    );
  }

  const v = quotation.vehicleSnapshot || {};
  const currency = "COP";

  return (
    <div className="p-6 space-y-6 bg-slate-50 min-h-screen">
      {/* ── Header ── */}
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate("/operations/quotations")}>
            Volver
          </Button>
          <div>
            <Space>
              <Title level={3} className="!mb-0">
                {quotation.quotationNumber}
              </Title>
              <Tag color="blue">{(STATUS_LABELS[quotation.status] || quotation.status)?.toUpperCase()}</Tag>
              <Tag>v{quotation.currentRevision || 1}</Tag>
            </Space>
            <div className="text-xs text-slate-500">
              {v.brand} {v.model} {v.year} · {v.plate}
            </div>
          </div>
        </Space>

        <Space wrap>
          {nextStatuses.map((status) => (
            <Button
              key={status}
              type={status === "approved" || status === "accepted" ? "primary" : "default"}
              icon={<CheckOutlined />}
              loading={saving}
              onClick={() => updateStatus(status)}
            >
              Marcar {STATUS_LABELS[status] || status}
            </Button>
          ))}
          <Button icon={<PrinterOutlined />} onClick={() => window.print()}>
            Imprimir / PDF
          </Button>
        </Space>
      </div>

      {/* ── Tabs ── */}
      <Tabs
        defaultActiveKey="overview"
        items={[
          {
            key: "overview",
            label: "Resumen y Vehículo",
            children: (
              <Row gutter={[16, 16]}>
                <Col xs={24} lg={12}>
                  <Card title="Información del Cliente" bordered={false} className="shadow-sm rounded-xl">
                    <Descriptions column={1} size="small">
                      <Descriptions.Item label="Nombre">
                        {quotation.client?.name} {quotation.client?.surname} {quotation.client?.lastname}
                      </Descriptions.Item>
                      <Descriptions.Item label="Teléfono">
                        {quotation.client?.telephone_number || "—"}
                      </Descriptions.Item>
                      <Descriptions.Item label="Correo">
                        {quotation.client?.email || "—"}
                      </Descriptions.Item>
                    </Descriptions>
                  </Card>
                </Col>
                <Col xs={24} lg={12}>
                  <Card title="Snapshot del Vehículo" bordered={false} className="shadow-sm rounded-xl">
                    <Descriptions column={2} size="small">
                      <Descriptions.Item label="Marca">{v.brand}</Descriptions.Item>
                      <Descriptions.Item label="Modelo">{v.model}</Descriptions.Item>
                      <Descriptions.Item label="Año">{v.year}</Descriptions.Item>
                      <Descriptions.Item label="Placa">{v.plate}</Descriptions.Item>
                      <Descriptions.Item label="Versión">{v.trim || "—"}</Descriptions.Item>
                      <Descriptions.Item label="Código Pintura">{v.paintCode || "—"}</Descriptions.Item>
                      <Descriptions.Item label="VIN" span={2}>{v.vin || "—"}</Descriptions.Item>
                    </Descriptions>
                  </Card>
                </Col>
              </Row>
            ),
          },

          {
            key: "damage",
            label: `Evaluación de Daños (${damageItems.length})`,
            children: (
              <Card
                bordered={false}
                className="shadow-sm rounded-xl"
                extra={
                  <Space>
                    <Button icon={<PlusOutlined />} onClick={addDamageRow}>
                      Agregar Pieza Dañada
                    </Button>
                    <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={saveDamageAssessment}>
                      Guardar Evaluación
                    </Button>
                  </Space>
                }
              >
                <Table
                  rowKey={(_, idx) => idx}
                  dataSource={damageItems}
                  pagination={false}
                  scroll={{ x: "max-content" }}
                  columns={[
                    {
                      title: "Nombre de Pieza",
                      render: (_, row, idx) => (
                        <Input
                          value={row.partName}
                          placeholder="ej. Parachoques Delantero"
                          onChange={(e) => updateDamageItem(idx, "partName", e.target.value)}
                        />
                      ),
                    },
                    {
                      title: "Zona",
                      render: (_, row, idx) => (
                        <Select
                          value={row.zone}
                          className="w-28"
                          onChange={(val) => updateDamageItem(idx, "zone", val)}
                          options={[
                            { value: "front", label: "Frontal" },
                            { value: "rear", label: "Trasera" },
                            { value: "left", label: "Izquierda" },
                            { value: "right", label: "Derecha" },
                            { value: "top", label: "Techo" },
                            { value: "other", label: "Otra" },
                          ]}
                        />
                      ),
                    },
                    {
                      title: "Daño",
                      render: (_, row, idx) => (
                        <Select
                          value={row.damageType}
                          className="w-32"
                          onChange={(val) => updateDamageItem(idx, "damageType", val)}
                          options={[
                            { value: "dent", label: "Abolladura" },
                            { value: "scratch", label: "Rayón" },
                            { value: "crack", label: "Grieta" },
                            { value: "deformation", label: "Deformación" },
                            { value: "broken", label: "Roto" },
                          ]}
                        />
                      ),
                    },
                    {
                      title: "Severidad",
                      render: (_, row, idx) => (
                        <Select
                          value={row.severity}
                          className="w-28"
                          onChange={(val) => updateDamageItem(idx, "severity", val)}
                          options={[
                            { value: "minor", label: "Leve" },
                            { value: "moderate", label: "Moderado" },
                            { value: "severe", label: "Severo" },
                            { value: "total", label: "Pérdida Total" },
                          ]}
                        />
                      ),
                    },
                    {
                      title: "Acción",
                      render: (_, row, idx) => (
                        <Select
                          value={row.recommendedAction}
                          className="w-28"
                          onChange={(val) => updateDamageItem(idx, "recommendedAction", val)}
                          options={[
                            { value: "repair", label: "Reparar" },
                            { value: "replace", label: "Reemplazar" },
                            { value: "paint_only", label: "Solo Pintura" },
                            { value: "blend", label: "Difuminar" },
                          ]}
                        />
                      ),
                    },
                    {
                      title: "",
                      render: (_, __, idx) => (
                        <Button
                          danger
                          type="text"
                          icon={<DeleteOutlined />}
                          onClick={() => removeDamageItem(idx)}
                        />
                      ),
                    },
                  ]}
                />
                <Divider />
                <Input.TextArea
                  rows={3}
                  value={generalObservations}
                  onChange={(e) => setGeneralObservations(e.target.value)}
                  placeholder="Observaciones generales del evaluador..."
                />
              </Card>
            ),
          },

          {
            key: "estimate",
            label: `Presupuesto y Revisiones (${quotation.revisions?.length || 0})`,
            children: (
              <Row gutter={[16, 16]}>
                <Col xs={24} xl={17}>
                  <Card
                    bordered={false}
                    className="shadow-sm rounded-xl"
                    title="Operaciones de Reparación"
                    extra={
                      <Space>
                        {operationsCatalog.length > 0 && (
                          <Select
                            placeholder="Agregar del catálogo..."
                            className="w-56"
                            onSelect={(opId) => {
                              const op = operationsCatalog.find((o) => o._id === opId);
                              if (op) addLineItem(op);
                            }}
                            options={operationsCatalog.map((op) => ({
                              value: op._id,
                              label: `[${op.specialty}] ${op.name}`,
                            }))}
                          />
                        )}
                        <Button icon={<PlusOutlined />} onClick={() => addLineItem()}>
                          Agregar Línea
                        </Button>
                      </Space>
                    }
                  >
                    <Table
                      rowKey={(_, idx) => idx}
                      dataSource={lineItems}
                      pagination={false}
                      size="small"
                      scroll={{ x: 980 }}
                      columns={[
                        {
                          title: "Operación",
                          width: 240,
                          render: (_, row, idx) => (
                            <Input
                              value={row.description}
                              placeholder="Descripción de la operación"
                              onChange={(e) => updateLineItem(idx, "description", e.target.value)}
                            />
                          ),
                        },
                        {
                          title: "Especialidad",
                          width: 135,
                          render: (_, row, idx) => (
                            <Select
                              value={row.specialty}
                              className="w-full"
                              onChange={(val) => updateLineItem(idx, "specialty", val)}
                              options={[
                                { value: "bodywork", label: "Latonería" },
                                { value: "paint", label: "Pintura" },
                                { value: "mechanical", label: "Mecánica" },
                                { value: "electrical", label: "Eléctrica" },
                                { value: "calibration", label: "Calibración" },
                              ]}
                            />
                          ),
                        },
                        {
                          title: "Fuente",
                          width: 105,
                          render: (_, row) => {
                            const src = row.timeSource || (row.operation ? "catalog" : "manual");
                            const meta =
                              src === "ai_gemini"
                                ? { color: "purple", label: "IA Gemini" }
                                : src === "catalog"
                                  ? { color: "blue", label: "Catálogo" }
                                  : { color: "default", label: "Manual" };
                            const tag = <Tag color={meta.color}>{meta.label}</Tag>;
                            return row.rationale ? (
                              <Tooltip title={row.rationale}>{tag}</Tooltip>
                            ) : (
                              tag
                            );
                          },
                        },
                        {
                          title: "Horas",
                          width: 85,
                          render: (_, row, idx) => (
                            <InputNumber
                              min={0}
                              step={0.5}
                              className="w-full"
                              value={row.hours}
                              onChange={(val) => updateLineItem(idx, "hours", val || 0)}
                            />
                          ),
                        },
                        {
                          title: `Tarifa (${currency}/h)`,
                          width: 130,
                          render: (_, row, idx) => (
                            <InputNumber
                              min={0}
                              className="w-full"
                              formatter={numberFormatter}
                              parser={numberParser}
                              value={row.hourlyRate}
                              onChange={(val) => updateLineItem(idx, "hourlyRate", val || 0)}
                            />
                          ),
                        },
                        {
                          title: `Repuestos (${currency})`,
                          width: 135,
                          render: (_, row, idx) => (
                            <InputNumber
                              min={0}
                              className="w-full"
                              formatter={numberFormatter}
                              parser={numberParser}
                              value={row.partsTotal}
                              onChange={(val) => updateLineItem(idx, "partsTotal", val || 0)}
                            />
                          ),
                        },
                        {
                          title: "Total Línea",
                          width: 125,
                          align: "right",
                          render: (_, row) => {
                            const total =
                              Number(row.hours || 0) * Number(row.hourlyRate || 0) +
                              Number(row.partsTotal || 0) +
                              Number(row.materialsTotal || 0) +
                              Number(row.externalTotal || 0);
                            return <Text strong>{formatMoney(total, currency)}</Text>;
                          },
                        },
                        {
                          title: "",
                          width: 48,
                          fixed: "right",
                          render: (_, __, idx) => (
                            <Button
                              danger
                              type="text"
                              icon={<DeleteOutlined />}
                              onClick={() => removeLineItem(idx)}
                            />
                          ),
                        },
                      ]}
                    />
                  </Card>
                </Col>

                <Col xs={24} xl={7}>
                  <Card title="Desglose de Costos" bordered={false} className="shadow-sm rounded-xl space-y-3">
                    <div className="flex justify-between text-sm">
                      <Text type="secondary">Mano de Obra</Text>
                      <Text>{formatMoney(totals.subtotalLabor, currency)}</Text>
                    </div>
                    <div className="flex justify-between text-sm">
                      <Text type="secondary">Repuestos</Text>
                      <Text>{formatMoney(totals.subtotalParts, currency)}</Text>
                    </div>
                    <div className="flex justify-between text-sm">
                      <Text type="secondary">Materiales</Text>
                      <Text>{formatMoney(totals.subtotalMaterials, currency)}</Text>
                    </div>
                    <div className="flex justify-between text-sm items-center">
                      <Text type="secondary">Descuento ({currency})</Text>
                      <InputNumber
                        min={0}
                        size="small"
                        formatter={numberFormatter}
                        parser={numberParser}
                        value={discountTotal}
                        onChange={(v) => setDiscountTotal(v || 0)}
                      />
                    </div>
                    <div className="flex justify-between text-sm items-center">
                      <Text type="secondary">Impuesto</Text>
                      <InputNumber min={0} max={1} step={0.01} size="small" value={taxRate} onChange={(v) => setTaxRate(v || 0)} />
                    </div>
                    <div className="flex justify-between text-sm">
                      <Text type="secondary">IVA / Impuesto</Text>
                      <Text>{formatMoney(totals.taxTotal, currency)}</Text>
                    </div>
                    <Divider className="!my-2" />
                    <div className="flex justify-between text-lg font-bold">
                      <span>Total General ({currency})</span>
                      <span>{formatMoney(totals.grandTotal, currency)}</span>
                    </div>
                    <Input
                      placeholder="Resumen de revisión (opcional)"
                      value={changeSummary}
                      onChange={(e) => setChangeSummary(e.target.value)}
                    />
                    <Button
                      type="primary"
                      block
                      icon={<SaveOutlined />}
                      loading={saving}
                      onClick={saveRevision}
                    >
                      Guardar Revisión (v{(quotation.currentRevision || 0) + 1})
                    </Button>
                  </Card>
                </Col>
              </Row>
            ),
          },
        ]}
      />
    </div>
  );
};

export default QuotationDetail;
