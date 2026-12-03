import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import {
  Button,
  Card,
  Col,
  Empty,
  Form,
  Input,
  InputNumber,
  Row,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Typography,
  message,
} from "antd";
import {
  ApartmentOutlined,
  PlusOutlined,
  SearchOutlined,
  ToolOutlined,
} from "@ant-design/icons";
import quotationsService from "../../../../services/quotations";

const { Title, Text } = Typography;

const SPECIALTY_OPTIONS = [
  { value: "bodywork", label: "Latonería", color: "orange" },
  { value: "paint", label: "Pintura", color: "purple" },
  { value: "mechanical", label: "Mecánica", color: "blue" },
  { value: "electrical", label: "Eléctrica", color: "gold" },
  { value: "calibration", label: "Calibración", color: "cyan" },
];

const CATEGORY_OPTIONS = [
  { value: "remove_install", label: "Remoción / Instalación" },
  { value: "replace", label: "Reemplazo" },
  { value: "repair", label: "Reparación" },
  { value: "straighten", label: "Enderezado" },
  { value: "prep", label: "Preparación" },
  { value: "refinish", label: "Acabado / Pintura" },
  { value: "blend", label: "Difuminado" },
  { value: "diagnostic", label: "Diagnóstico" },
  { value: "calibration", label: "Calibración" },
  { value: "other", label: "Otra" },
];

const UNIT_OPTIONS = [
  { value: "hours", label: "Horas" },
  { value: "units", label: "Unidades" },
  { value: "panel", label: "Panel" },
  { value: "fixed", label: "Fijo" },
];

const ZONE_OPTIONS = [
  { value: "front", label: "Frontal" },
  { value: "rear", label: "Trasera" },
  { value: "left", label: "Izquierda" },
  { value: "right", label: "Derecha" },
  { value: "top", label: "Techo" },
  { value: "other", label: "Otra" },
];

const RULE_TYPE_OPTIONS = [
  { value: "requires", label: "Requiere", color: "blue" },
  { value: "includes", label: "Incluye", color: "green" },
  { value: "overlaps", label: "Solapamiento", color: "orange" },
  { value: "excludes", label: "Excluye", color: "red" },
];

function OperationsCatalog() {
  const token = useSelector(
    (state) =>
      state.auth?.accessToken ||
      state.auth?.user?.accessToken ||
      state.auth?.token ||
      localStorage.getItem("token")
  );

  const [opForm] = Form.useForm();
  const [ruleForm] = Form.useForm();

  const [operations, setOperations] = useState([]);
  const [rules, setRules] = useState([]);
  const [loadingOps, setLoadingOps] = useState(false);
  const [loadingRules, setLoadingRules] = useState(false);
  const [savingOp, setSavingOp] = useState(false);
  const [savingRule, setSavingRule] = useState(false);

  const [specialtyFilter, setSpecialtyFilter] = useState("all");
  const [search, setSearch] = useState("");
  const selectedRuleType = Form.useWatch("ruleType", ruleForm);

  const fetchOperations = useCallback(async () => {
    if (!token) return;
    setLoadingOps(true);
    try {
      const res = await quotationsService.listOperations(token);
      setOperations(res.data?.data || []);
    } catch (err) {
      message.error(err.response?.data?.message || "Error al cargar el catálogo");
    } finally {
      setLoadingOps(false);
    }
  }, [token]);

  const fetchRules = useCallback(async () => {
    if (!token) return;
    setLoadingRules(true);
    try {
      const res = await quotationsService.listRules(token);
      setRules(res.data?.data || []);
    } catch (err) {
      message.error(err.response?.data?.message || "Error al cargar las reglas");
    } finally {
      setLoadingRules(false);
    }
  }, [token]);

  useEffect(() => {
    fetchOperations();
    fetchRules();
  }, [fetchOperations, fetchRules]);

  const handleCreateOperation = async (values) => {
    setSavingOp(true);
    try {
      await quotationsService.createOperation(token, {
        ...values,
        code: values.code.trim().toUpperCase(),
      });
      message.success("Operación registrada en el catálogo");
      opForm.resetFields();
      await fetchOperations();
    } catch (err) {
      message.error(err.response?.data?.message || "Error al registrar la operación");
    } finally {
      setSavingOp(false);
    }
  };

  const handleCreateRule = async (values) => {
    setSavingRule(true);
    try {
      await quotationsService.createRule(token, values);
      message.success("Regla de operación creada");
      ruleForm.resetFields();
      await fetchRules();
    } catch (err) {
      message.error(err.response?.data?.message || "Error al crear la regla");
    } finally {
      setSavingRule(false);
    }
  };

  const filteredOperations = useMemo(() => {
    return operations.filter((op) => {
      if (specialtyFilter !== "all" && op.specialty !== specialtyFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        (op.code || "").toLowerCase().includes(q) ||
        (op.name || "").toLowerCase().includes(q) ||
        (op.description || "").toLowerCase().includes(q)
      );
    });
  }, [operations, specialtyFilter, search]);

  const operationColumns = [
    {
      title: "Código",
      dataIndex: "code",
      width: 130,
      render: (code) => <Tag className="font-mono">{code}</Tag>,
    },
    {
      title: "Operación",
      dataIndex: "name",
      render: (name, record) => (
        <div>
          <div className="font-medium text-slate-800">{name}</div>
          {record.description && (
            <Text type="secondary" className="text-xs">
              {record.description}
            </Text>
          )}
        </div>
      ),
    },
    {
      title: "Especialidad",
      dataIndex: "specialty",
      width: 120,
      render: (val) => {
        const meta = SPECIALTY_OPTIONS.find((s) => s.value === val);
        return <Tag color={meta?.color || "default"}>{meta?.label || val}</Tag>;
      },
    },
    {
      title: "Categoría",
      dataIndex: "category",
      width: 150,
      render: (val) => CATEGORY_OPTIONS.find((c) => c.value === val)?.label || val,
    },
    {
      title: "Unidad",
      dataIndex: "defaultUnit",
      width: 90,
      render: (val) => UNIT_OPTIONS.find((u) => u.value === val)?.label || val,
    },
    {
      title: "Zonas / Piezas",
      dataIndex: "appliesToZones",
      width: 180,
      render: (zones = []) =>
        zones.length ? (
          <Space size={[4, 4]} wrap>
            {zones.map((z) => (
              <Tag key={z}>{ZONE_OPTIONS.find((o) => o.value === z)?.label || z}</Tag>
            ))}
          </Space>
        ) : (
          <Text type="secondary">—</Text>
        ),
    },
  ];

  const ruleColumns = [
    {
      title: "Regla",
      dataIndex: "name",
      render: (name, record) => (
        <div>
          <div className="font-medium text-slate-800">{name}</div>
          {record.description && (
            <Text type="secondary" className="text-xs">
              {record.description}
            </Text>
          )}
        </div>
      ),
    },
    {
      title: "Tipo",
      dataIndex: "ruleType",
      width: 120,
      render: (val) => {
        const meta = RULE_TYPE_OPTIONS.find((r) => r.value === val);
        return <Tag color={meta?.color || "default"}>{meta?.label || val}</Tag>;
      },
    },
    {
      title: "Operación Origen",
      dataIndex: "sourceOperation",
      render: (op) => (op ? `${op.code} · ${op.name}` : "—"),
    },
    {
      title: "Operación Destino",
      dataIndex: "targetOperation",
      render: (op) => (op ? `${op.code} · ${op.name}` : "—"),
    },
    {
      title: "Ajuste Solapamiento",
      width: 150,
      render: (_, r) =>
        r.ruleType === "overlaps"
          ? `${r.overlapAdjustmentHours || 0}h / ${r.overlapAdjustmentPercent || 0}%`
          : "—",
    },
  ];

  const opSelectOptions = operations.map((op) => ({
    value: op._id,
    label: `[${op.code}] ${op.name}`,
  }));

  return (
    <div className="space-y-4 w-full min-w-0">
      <div>
        <Text type="secondary" className="text-xs sm:text-sm">
          Registra operaciones estándar por especialidad, zonas del vehículo y reglas de compatibilidad o solapamiento
        </Text>
      </div>

      <Tabs
        defaultActiveKey="operations"
        items={[
          {
            key: "operations",
            label: (
              <span>
                <ToolOutlined /> Operaciones ({operations.length})
              </span>
            ),
            children: (
              <Row gutter={[16, 16]}>
                <Col xs={24} xl={9}>
                  <Card title="Nueva Operación" bordered={false} className="shadow-sm rounded-xl">
                    <Form
                      form={opForm}
                      layout="vertical"
                      onFinish={handleCreateOperation}
                      initialValues={{
                        specialty: "bodywork",
                        category: "repair",
                        defaultUnit: "hours",
                      }}
                    >
                      <Form.Item
                        name="code"
                        label="Código"
                        rules={[{ required: true, message: "El código es obligatorio" }]}
                      >
                        <Input placeholder="Ej. BW-HOOD-REP" className="uppercase" />
                      </Form.Item>

                      <Form.Item
                        name="name"
                        label="Nombre de la Operación"
                        rules={[{ required: true, message: "El nombre es obligatorio" }]}
                      >
                        <Input placeholder="Ej. Enderezado de capó" />
                      </Form.Item>

                      <Row gutter={12}>
                        <Col xs={24} sm={12}>
                          <Form.Item
                            name="specialty"
                            label="Especialidad"
                            rules={[{ required: true }]}
                          >
                            <Select options={SPECIALTY_OPTIONS} />
                          </Form.Item>
                        </Col>
                        <Col xs={24} sm={12}>
                          <Form.Item name="category" label="Categoría">
                            <Select options={CATEGORY_OPTIONS} />
                          </Form.Item>
                        </Col>
                      </Row>

                      <Row gutter={12}>
                        <Col xs={24} sm={12}>
                          <Form.Item name="defaultUnit" label="Unidad">
                            <Select options={UNIT_OPTIONS} />
                          </Form.Item>
                        </Col>
                        <Col xs={24} sm={12}>
                          <Form.Item name="appliesToZones" label="Zonas / Piezas">
                            <Select
                              mode="tags"
                              placeholder="Seleccionar o escribir..."
                              options={ZONE_OPTIONS}
                            />
                          </Form.Item>
                        </Col>
                      </Row>

                      <Form.Item name="description" label="Descripción">
                        <Input.TextArea rows={2} placeholder="Detalle técnico opcional..." />
                      </Form.Item>

                      <Button
                        type="primary"
                        htmlType="submit"
                        icon={<PlusOutlined />}
                        loading={savingOp}
                        block
                      >
                        Registrar Operación
                      </Button>
                    </Form>
                  </Card>
                </Col>

                <Col xs={24} xl={15}>
                  <Card bordered={false} className="shadow-sm rounded-xl">
                    <div className="flex flex-col sm:flex-row gap-3 mb-4 justify-between">
                      <Select
                        value={specialtyFilter}
                        onChange={setSpecialtyFilter}
                        className="w-full sm:w-48"
                        options={[
                          { value: "all", label: "Todas las especialidades" },
                          ...SPECIALTY_OPTIONS,
                        ]}
                      />
                      <Input
                        placeholder="Buscar por código o nombre..."
                        prefix={<SearchOutlined className="text-slate-400" />}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full sm:w-64"
                        allowClear
                      />
                    </div>

                    <Table
                      rowKey="_id"
                      size="small"
                      columns={operationColumns}
                      dataSource={filteredOperations}
                      loading={loadingOps}
                      scroll={{ x: "max-content" }}
                      locale={{ emptyText: <Empty description="Sin operaciones registradas" /> }}
                      pagination={{ pageSize: 10 }}
                    />
                  </Card>
                </Col>
              </Row>
            ),
          },
          {
            key: "rules",
            label: (
              <span>
                <ApartmentOutlined /> Reglas de Operaciones ({rules.length})
              </span>
            ),
            children: (
              <Row gutter={[16, 16]}>
                <Col xs={24} xl={9}>
                  <Card title="Nueva Regla" bordered={false} className="shadow-sm rounded-xl">
                    <Form
                      form={ruleForm}
                      layout="vertical"
                      onFinish={handleCreateRule}
                      initialValues={{
                        ruleType: "requires",
                        overlapAdjustmentHours: 0,
                        overlapAdjustmentPercent: 0,
                      }}
                    >
                      <Form.Item
                        name="name"
                        label="Nombre de la Regla"
                        rules={[{ required: true, message: "El nombre es obligatorio" }]}
                      >
                        <Input placeholder="Ej. Pintura requiere preparación" />
                      </Form.Item>

                      <Form.Item
                        name="ruleType"
                        label="Tipo de Regla"
                        rules={[{ required: true }]}
                      >
                        <Select options={RULE_TYPE_OPTIONS} />
                      </Form.Item>

                      <Form.Item
                        name="sourceOperation"
                        label="Operación Origen"
                        rules={[{ required: true, message: "Selecciona la operación origen" }]}
                      >
                        <Select
                          showSearch
                          optionFilterProp="label"
                          placeholder="Buscar operación..."
                          options={opSelectOptions}
                        />
                      </Form.Item>

                      <Form.Item
                        name="targetOperation"
                        label="Operación Destino"
                        rules={[{ required: true, message: "Selecciona la operación destino" }]}
                      >
                        <Select
                          showSearch
                          optionFilterProp="label"
                          placeholder="Buscar operación..."
                          options={opSelectOptions}
                        />
                      </Form.Item>

                      {selectedRuleType === "overlaps" && (
                        <Row gutter={12}>
                          <Col span={12}>
                            <Form.Item name="overlapAdjustmentHours" label="Ajuste (Horas)">
                              <InputNumber min={0} step={0.5} className="w-full" />
                            </Form.Item>
                          </Col>
                          <Col span={12}>
                            <Form.Item name="overlapAdjustmentPercent" label="Ajuste (%)">
                              <InputNumber min={0} max={100} className="w-full" />
                            </Form.Item>
                          </Col>
                        </Row>
                      )}

                      <Form.Item name="description" label="Descripción">
                        <Input.TextArea rows={2} placeholder="Justificación técnica..." />
                      </Form.Item>

                      <Button
                        type="primary"
                        htmlType="submit"
                        icon={<PlusOutlined />}
                        loading={savingRule}
                        block
                      >
                        Crear Regla
                      </Button>
                    </Form>
                  </Card>
                </Col>

                <Col xs={24} xl={15}>
                  <Card bordered={false} className="shadow-sm rounded-xl">
                    <Table
                      rowKey="_id"
                      size="small"
                      columns={ruleColumns}
                      dataSource={rules}
                      loading={loadingRules}
                      scroll={{ x: "max-content" }}
                      locale={{ emptyText: <Empty description="Sin reglas registradas" /> }}
                      pagination={{ pageSize: 10 }}
                    />
                  </Card>
                </Col>
              </Row>
            ),
          },
        ]}
      />
    </div>
  );
}

export default OperationsCatalog;
