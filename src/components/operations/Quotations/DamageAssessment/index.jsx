import { Button, Card, Divider, Input, Select, Space, Table } from "antd";
import { DeleteOutlined, PlusOutlined, SaveOutlined } from "@ant-design/icons";

function DamageAssessment({ damageItems, generalObservations, saving, onObservationsChange, onAddRow, onUpdateItem, onRemoveItem, onSave }) {
  return (
    <Card
      bordered={false}
      className="shadow-sm rounded-xl"
      extra={
        <Space>
          <Button icon={<PlusOutlined />} onClick={onAddRow}>Agregar Pieza Dañada</Button>
          <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={onSave}>
            Guardar Evaluación
          </Button>
        </Space>
      }
    >
      <Table
        rowKey={(_, index) => index}
        dataSource={damageItems}
        pagination={false}
        scroll={{ x: "max-content" }}
        columns={[
          {
            title: "Nombre de Pieza",
            render: (_, row, index) => (
              <Input value={row.partName} placeholder="ej. Parachoques Delantero"
                onChange={(event) => onUpdateItem(index, "partName", event.target.value)} />
            ),
          },
          {
            title: "Zona",
            render: (_, row, index) => (
              <Select value={row.zone} className="w-28"
                onChange={(value) => onUpdateItem(index, "zone", value)}
                options={[
                  { value: "front", label: "Frontal" }, { value: "rear", label: "Trasera" },
                  { value: "left", label: "Izquierda" }, { value: "right", label: "Derecha" },
                  { value: "top", label: "Techo" }, { value: "other", label: "Otra" },
                ]} />
            ),
          },
          {
            title: "Daño",
            render: (_, row, index) => (
              <Select value={row.damageType} className="w-32"
                onChange={(value) => onUpdateItem(index, "damageType", value)}
                options={[
                  { value: "dent", label: "Abolladura" }, { value: "scratch", label: "Rayón" },
                  { value: "crack", label: "Grieta" }, { value: "deformation", label: "Deformación" },
                  { value: "broken", label: "Roto" },
                ]} />
            ),
          },
          {
            title: "Severidad",
            render: (_, row, index) => (
              <Select value={row.severity} className="w-28"
                onChange={(value) => onUpdateItem(index, "severity", value)}
                options={[
                  { value: "minor", label: "Leve" }, { value: "moderate", label: "Moderado" },
                  { value: "severe", label: "Severo" }, { value: "total", label: "Pérdida Total" },
                ]} />
            ),
          },
          {
            title: "Acción",
            render: (_, row, index) => (
              <Select value={row.recommendedAction} className="w-28"
                onChange={(value) => onUpdateItem(index, "recommendedAction", value)}
                options={[
                  { value: "repair", label: "Reparar" }, { value: "replace", label: "Reemplazar" },
                  { value: "paint_only", label: "Solo Pintura" }, { value: "blend", label: "Difuminar" },
                ]} />
            ),
          },
          {
            title: "",
            render: (_, __, index) => (
              <Button danger type="text" icon={<DeleteOutlined />} onClick={() => onRemoveItem(index)} />
            ),
          },
        ]}
      />
      <Divider />
      <Input.TextArea rows={3} value={generalObservations}
        onChange={(event) => onObservationsChange(event.target.value)}
        placeholder="Observaciones generales del evaluador..." />
    </Card>
  );
}

export default DamageAssessment;