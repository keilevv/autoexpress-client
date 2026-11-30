import React, { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Button,
  Card,
  Col,
  Empty,
  Input,
  Row,
  Statistic,
  Table,
  Tabs,
  Tag,
  Typography,
  message,
} from "antd";
import {
  FileTextOutlined,
  PlusOutlined,
  SearchOutlined,
  CarOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  DollarOutlined,
} from "@ant-design/icons";
import quotationsService from "../../../services/quotations";

const { Title, Text } = Typography;

const STATUS_META = {
  draft: { color: "default", label: "Borrador" },
  in_review: { color: "processing", label: "En revisión" },
  approved: { color: "cyan", label: "Aprobada" },
  sent: { color: "blue", label: "Enviada" },
  accepted: { color: "success", label: "Aceptada" },
  rejected: { color: "error", label: "Rechazada" },
  expired: { color: "warning", label: "Vencida" },
  converted: { color: "purple", label: "Convertida" },
  cancelled: { color: "default", label: "Cancelada" },
};

const QuotationsDashboard = () => {
  const navigate = useNavigate();
  const token = useSelector(
    (state) =>
      state.auth?.accessToken ||
      state.auth?.user?.accessToken ||
      state.auth?.token ||
      localStorage.getItem("token")
  );

  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");

  const fetchQuotations = async (status = statusFilter) => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await quotationsService.list(token, status);
      setQuotations(res.data?.data || []);
    } catch (err) {
      message.error(err.response?.data?.message || "Error al cargar las cotizaciones");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuotations(statusFilter);
  }, [statusFilter, token]);

  const filteredQuotations = useMemo(() => {
    if (!search.trim()) return quotations;
    const q = search.toLowerCase();
    return quotations.filter((item) => {
      const clientName = `${item.client?.name || ""} ${item.client?.surname || ""}`.toLowerCase();
      const vehicle = `${item.vehicleSnapshot?.brand || ""} ${item.vehicleSnapshot?.model || ""} ${item.vehicleSnapshot?.plate || ""}`.toLowerCase();
      return (
        (item.quotationNumber || "").toLowerCase().includes(q) ||
        clientName.includes(q) ||
        vehicle.includes(q)
      );
    });
  }, [quotations, search]);

  const stats = useMemo(() => {
    const total = quotations.length;
    const pending = quotations.filter((q) => ["draft", "in_review"].includes(q.status)).length;
    const approved = quotations.filter((q) => ["approved", "sent", "accepted"].includes(q.status)).length;
    const totalValue = quotations.reduce((sum, q) => sum + Number(q.grandTotal || 0), 0);
    return { total, pending, approved, totalValue };
  }, [quotations]);

  const columns = [
    {
      title: "Cotización #",
      dataIndex: "quotationNumber",
      key: "quotationNumber",
      render: (num, record) => (
        <Button
          type="link"
          className="p-0 font-semibold"
          onClick={() => navigate(`/operations/quotations/${record._id}`)}
        >
          {num}
        </Button>
      ),
    },
    {
      title: "Cliente",
      key: "client",
      render: (_, record) => (
        <div>
          <div className="font-medium text-slate-800">
            {record.client ? `${record.client.name} ${record.client.surname || ""}` : "—"}
          </div>
          <Text type="secondary" className="text-xs">
            {record.client?.telephone_number || record.client?.email || ""}
          </Text>
        </div>
      ),
    },
    {
      title: "Vehículo",
      key: "vehicle",
      render: (_, record) => {
        const v = record.vehicleSnapshot || record.car || {};
        return (
          <div className="flex items-center gap-2">
            <CarOutlined className="text-slate-400" />
            <div>
              <div className="font-medium text-slate-800">
                {v.brand} {v.model} {v.year}
              </div>
              <Text type="secondary" className="text-xs">
                {v.plate} {v.trim ? `· ${v.trim}` : ""}
              </Text>
            </div>
          </div>
        );
      },
    },
    {
      title: "Estado",
      dataIndex: "status",
      key: "status",
      render: (status) => {
        const meta = STATUS_META[status] || { color: "default", label: status };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: "Rev",
      dataIndex: "currentRevision",
      key: "currentRevision",
      render: (rev) => <Tag>v{rev || 1}</Tag>,
    },
    {
      title: "Total",
      dataIndex: "grandTotal",
      key: "grandTotal",
      align: "right",
      render: (total) => (
        <span className="font-semibold text-slate-900">
          {new Intl.NumberFormat("es-CO", {
            style: "currency",
            currency: "COP",
            maximumFractionDigits: 0,
          }).format(Number(total || 0))}
        </span>
      ),
    },
    {
      title: "Acción",
      key: "action",
      align: "right",
      render: (_, record) => (
        <Button size="small" onClick={() => navigate(`/operations/quotations/${record._id}`)}>
          Abrir
        </Button>
      ),
    },
  ];

  return (
    <div className="p-3 sm:p-6 space-y-4 sm:space-y-6 bg-slate-50 min-h-screen">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <Title level={3} className="!mb-1 !text-xl sm:!text-2xl">
            Cotizaciones de Reparación
          </Title>
          <Text type="secondary" className="text-xs sm:text-sm">
            Administra presupuestos de colisión, evaluaciones de daños y revisiones
          </Text>
        </div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          size="large"
          className="w-full sm:w-auto"
          onClick={() => navigate("/operations/quotations/new")}
        >
          Nueva Cotización
        </Button>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} className="shadow-sm rounded-xl">
            <Statistic title="Total de Cotizaciones" value={stats.total} prefix={<FileTextOutlined />} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} className="shadow-sm rounded-xl">
            <Statistic title="Borrador y En Revisión" value={stats.pending} prefix={<ClockCircleOutlined />} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} className="shadow-sm rounded-xl">
            <Statistic title="Aprobadas / Activas" value={stats.approved} prefix={<CheckCircleOutlined />} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} className="shadow-sm rounded-xl">
            <Statistic
              title="Valor Total Cotizado"
              value={stats.totalValue}
              precision={2}
              prefix={<DollarOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Card bordered={false} className="shadow-sm rounded-xl" styles={{ body: { padding: "12px 16px" } }}>
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 mb-4">
          <div className="w-full lg:w-auto overflow-x-auto">
            <Tabs
              activeKey={statusFilter}
              onChange={setStatusFilter}
              items={[
                { key: "all", label: "Todas" },
                { key: "draft", label: "Borrador" },
                { key: "in_review", label: "En revisión" },
                { key: "approved", label: "Aprobada" },
                { key: "sent", label: "Enviada" },
                { key: "accepted", label: "Aceptada" },
              ]}
            />
          </div>
          <Input
            placeholder="Buscar por #, cliente o placa..."
            prefix={<SearchOutlined className="text-slate-400" />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full lg:w-72"
            allowClear
          />
        </div>

        <Table
          rowKey="_id"
          columns={columns}
          dataSource={filteredQuotations}
          loading={loading}
          scroll={{ x: "max-content" }}
          locale={{ emptyText: <Empty description="Aún no hay cotizaciones" /> }}
          pagination={{ pageSize: 10, responsive: true }}
        />
      </Card>
    </div>
  );
};

export default QuotationsDashboard;
