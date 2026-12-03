import { Button, Space, Tag, Typography } from "antd";
import { ArrowLeftOutlined, CheckOutlined, PrinterOutlined } from "@ant-design/icons";

const { Title } = Typography;

function QuotationDetailHeader({ quotation, nextStatuses, statusLabels, saving, onBack, onUpdateStatus }) {
  const vehicle = quotation.vehicleSnapshot || {};

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
      <Space>
        <Button icon={<ArrowLeftOutlined />} onClick={onBack}>Volver</Button>
        <div>
          <Space>
            <Title level={3} className="!mb-0">{quotation.quotationNumber}</Title>
            <Tag color="blue">{(statusLabels[quotation.status] || quotation.status)?.toUpperCase()}</Tag>
            <Tag>v{quotation.currentRevision || 1}</Tag>
          </Space>
          <div className="text-xs text-slate-500">
            {vehicle.brand} {vehicle.model} {vehicle.year} · {vehicle.plate}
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
            onClick={() => onUpdateStatus(status)}
          >
            Marcar {statusLabels[status] || status}
          </Button>
        ))}
        <Button icon={<PrinterOutlined />} onClick={() => window.print()}>Imprimir / PDF</Button>
      </Space>
    </div>
  );
}

export default QuotationDetailHeader;