import { useEffect } from "react";
import { Button, Col, Form, Input, Row, Select, Space } from "antd";
import { SaveOutlined, UserAddOutlined } from "@ant-design/icons";

const VEHICLE_DETAIL_FIELDS = ["trim", "paintCode", "vin"];

function QuotationForm({
	clients,
	cars,
	initialValues,
	selectedClientId,
	selectedCar,
	loadingClients,
	loadingCars,
	saving,
	readOnlyVehicleFields,
	savingVehicleFields,
	searchClients,
	searchCars,
	onClientChange,
	onCarChange,
	onVehicleDetailChange,
	onVehicleDetailBlur,
	onSubmit,
	onCreateClient,
	onCancel,
}) {
	const [form] = Form.useForm();
	const formCarId = Form.useWatch("carId", form);

	useEffect(() => {
		if (!selectedCar) return;
		form.setFieldsValue(
			Object.fromEntries(
				VEHICLE_DETAIL_FIELDS.map((field) => [field, selectedCar[field] || ""])
			)
		);
	}, [form, selectedCar?._id]);

	useEffect(() => {
		if (formCarId && formCarId !== selectedCar?._id && !selectedCar) {
			form.setFieldValue("carId", undefined);
		}
	}, [form, formCarId, selectedCar]);

	const handleClientChange = (clientId) => {
		onClientChange(clientId);
		form.setFieldsValue({ carId: undefined, trim: "", paintCode: "", vin: "" });
	};

	return (
		<Form
			form={form}
			layout="vertical"
			initialValues={initialValues}
			onFinish={onSubmit}
		>
			<div className="flex justify-end mb-3">
				<Button
					icon={<UserAddOutlined />}
					onClick={() => onCreateClient(form.getFieldsValue())}
				>
					Crear cliente
				</Button>
			</div>
			<Row gutter={[16, 0]}>
				<Col xs={24} sm={12}>
					<Form.Item
						name="clientId"
						label="Cliente"
						rules={[{ required: true, message: "Selecciona un cliente" }]}
					>
						<Select
							showSearch
							filterOption={false}
							loading={loadingClients}
							placeholder="Buscar cliente por nombre o teléfono..."
							onChange={handleClientChange}
							onSearch={searchClients}
							options={clients.map((client) => ({
								value: client._id,
								label: `${client.name} ${client.surname || ""} (${client.telephone_number || client.email || ""})`,
							}))}
						/>
					</Form.Item>
				</Col>
				<Col xs={24} sm={12}>
					<Form.Item
						name="carId"
						label="Vehículo"
						rules={[{ required: true, message: "Selecciona un vehículo" }]}
					>
						<Select
							showSearch
							filterOption={false}
							disabled={!selectedClientId}
							loading={loadingCars}
							placeholder={selectedClientId ? "Buscar vehículo por placa o marca..." : "Primero selecciona un cliente"}
							onChange={onCarChange}
							onSearch={(value) => searchCars(value, selectedClientId)}
							options={cars.map((car) => ({
								value: car._id,
								label: `${car.plate} · ${car.brand} ${car.model} ${car.year}`,
							}))}
						/>
					</Form.Item>
				</Col>
			</Row>

			<Row gutter={[16, 0]}>
				<Col xs={24} sm={8}>
					<Form.Item name="trim" label="Versión / Trim">
						<Input
							placeholder="Ej. VX-L"
							readOnly={readOnlyVehicleFields.trim}
							disabled={savingVehicleFields.trim}
							onChange={(event) => onVehicleDetailChange("trim", event.target.value)}
							onBlur={() => onVehicleDetailBlur("trim")}
						/>
					</Form.Item>
				</Col>
				<Col xs={24} sm={8}>
					<Form.Item name="paintCode" label="Código de Pintura">
						<Input
							placeholder="Ej. 070 Blanco Perla"
							readOnly={readOnlyVehicleFields.paintCode}
							disabled={savingVehicleFields.paintCode}
							onChange={(event) => onVehicleDetailChange("paintCode", event.target.value)}
							onBlur={() => onVehicleDetailBlur("paintCode")}
						/>
					</Form.Item>
				</Col>
				<Col xs={24} sm={8}>
					<Form.Item name="vin" label="VIN">
						<Input
							placeholder="17 caracteres (opcional)"
							maxLength={17}
							readOnly={readOnlyVehicleFields.vin}
							disabled={savingVehicleFields.vin}
							onChange={(event) => onVehicleDetailChange("vin", event.target.value)}
							onBlur={() => onVehicleDetailBlur("vin")}
						/>
					</Form.Item>
				</Col>
			</Row>

			<Form.Item name="notes" label="Notas Iniciales">
				<Input.TextArea rows={3} placeholder="Motivo de ingreso o alcance inicial..." />
			</Form.Item>

			<Space className="w-full justify-end">
				<Button onClick={onCancel}>Cancelar</Button>
				<Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={saving}>
					Crear Cotización
				</Button>
			</Space>
		</Form>
	);
}

export default QuotationForm;