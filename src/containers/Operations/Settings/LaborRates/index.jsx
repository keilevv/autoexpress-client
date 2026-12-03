import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import {
  Button,
  Form,
  InputNumber,
  Modal,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  message,
} from "antd";
import { EditOutlined, PlusOutlined } from "@ant-design/icons";
import quotationsService from "../../../../services/quotations";
import employeesService from "../../../../services/employees";

const SPECIALTY_OPTIONS = [
  { value: "bodywork", label: "Latonería" },
  { value: "paint", label: "Pintura" },
  { value: "mechanical", label: "Mecánica" },
  { value: "electrical", label: "Eléctrica" },
  { value: "calibration", label: "Calibración" },
];

const formatMoney = (value) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

function LaborRatesSettings() {
  const token = useSelector(
    (state) =>
      state.auth?.accessToken ||
      state.auth?.user?.accessToken ||
      state.auth?.token ||
      localStorage.getItem("token")
  );
  const [form] = Form.useForm();
  const [rates, setRates] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingRate, setEditingRate] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  const loadData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [ratesResponse, employeesResponse] = await Promise.all([
        quotationsService.listLaborRates(token, true),
        employeesService.getEmployees(token, 1, 1000, "&archived=false"),
      ]);
      setRates(ratesResponse.data?.data || []);
      setEmployees(employeesResponse.data?.results || []);
    } catch (err) {
      message.error(err.response?.data?.message || "Error al cargar las tarifas");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openModal = (rate = null) => {
    setEditingRate(rate);
    form.resetFields();
    form.setFieldsValue(
      rate
        ? {
            specialty: rate.specialty,
            employee: rate.employee?._id || rate.employee || undefined,
            hourlyRate: rate.hourlyRate,
            currency: rate.currency || "COP",
            active: rate.active,
          }
        : {
            specialty: "bodywork",
            hourlyRate: 0,
            currency: "COP",
            active: true,
          }
    );
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingRate(null);
    form.resetFields();
  };

  const saveRate = async (values) => {
    setSaving(true);
    try {
      const payload = { ...values, currency: "COP" };
      if (editingRate) {
        await quotationsService.updateLaborRate(token, editingRate._id, payload);
        message.success("Tarifa actualizada");
      } else {
        await quotationsService.createLaborRate(token, payload);
        message.success("Tarifa creada");
      }
      closeModal();
      await loadData();
    } catch (err) {
      message.error(err.response?.data?.message || "Error al guardar la tarifa");
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      title: "Especialidad",
      dataIndex: "specialty",
      render: (specialty) =>
        SPECIALTY_OPTIONS.find((option) => option.value === specialty)?.label ||
        specialty,
    },
    {
      title: "Aplica a",
      render: (_, rate) =>
        rate.employee?.name || <Tag color="blue">Toda la especialidad</Tag>,
    },
    {
      title: "Tarifa por hora",
      dataIndex: "hourlyRate",
      align: "right",
      render: formatMoney,
    },
    {
      title: "Estado",
      dataIndex: "active",
      render: (active) => (
        <Tag color={active ? "green" : "default"}>
          {active ? "Activa" : "Inactiva"}
        </Tag>
      ),
    },
    {
      title: "Acciones",
      key: "actions",
      render: (_, rate) => (
        <Button
          aria-label="Editar tarifa"
          icon={<EditOutlined />}
          onClick={() => openModal(rate)}
        />
      ),
    },
  ];

  return (
    <div className="p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Typography.Title level={4} className="!mb-1">
            Tarifas de mano de obra
          </Typography.Title>
          <Typography.Text type="secondary">
            Define una tarifa base por especialidad y, cuando corresponda, una
            tarifa personalizada para un empleado.
          </Typography.Text>
        </div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => openModal()}
        >
          Nueva tarifa
        </Button>
      </div>

      <Table
        rowKey="_id"
        columns={columns}
        dataSource={rates}
        loading={loading}
        pagination={{ pageSize: 10 }}
        scroll={{ x: 700 }}
      />

      <Modal
        title={editingRate ? "Editar tarifa por hora" : "Nueva tarifa por hora"}
        open={modalOpen}
        onCancel={closeModal}
        footer={null}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={saveRate}>
          <Form.Item
            name="specialty"
            label="Especialidad"
            rules={[{ required: true, message: "Selecciona una especialidad" }]}
          >
            <Select options={SPECIALTY_OPTIONS} />
          </Form.Item>
          <Form.Item name="employee" label="Empleado (opcional)">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder="Aplicar a toda la especialidad"
              options={employees.map((employee) => ({
                value: employee._id,
                label: employee.name,
              }))}
            />
          </Form.Item>
          <Form.Item
            name="hourlyRate"
            label="Tarifa por hora (COP)"
            rules={[{ required: true, message: "Ingresa la tarifa por hora" }]}
          >
            <InputNumber
              min={0}
              precision={0}
              className="w-full"
              formatter={(value) =>
                value === undefined
                  ? ""
                  : `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
              }
              parser={(value) => (value ? value.replace(/,/g, "") : "")}
            />
          </Form.Item>
          {editingRate && (
            <Form.Item name="active" label="Estado">
              <Select
                options={[
                  { value: true, label: "Activa" },
                  { value: false, label: "Inactiva" },
                ]}
              />
            </Form.Item>
          )}
          <Space className="flex justify-end">
            <Button onClick={closeModal}>Cancelar</Button>
            <Button type="primary" htmlType="submit" loading={saving}>
              Guardar
            </Button>
          </Space>
        </Form>
      </Modal>
    </div>
  );
}

export default LaborRatesSettings;
