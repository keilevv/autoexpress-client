import { useEffect, useState, useCallback } from "react";
import _debounce from "lodash/debounce";
import dayjs from "dayjs";
import {
  Form,
  Input,
  Popover,
  DatePicker,
  Select,
  AutoComplete,
  Row,
  Col,
  Divider,
} from "antd";
import { InfoCircleOutlined } from "@ant-design/icons";
import useCars from "../../../hooks/useCars";
import { useSelector } from "react-redux";
import clientsService from "../../../services/clients";

function CarForm({
  setForm,
  setIsChanged,
  showFullForm = true,
  car,
  current = 1,
  isEditing = true,
  preselectedClientId = null,
}) {
  const [brand, setBrand] = useState("");
  const [disableModels, setDisableModels] = useState(true);
  const { getCarsApi, carBrands, carModels } = useCars();
  const [model, setModel] = useState("");
  const [form] = Form.useForm();
  const token = useSelector(
    (state) =>
      state.auth?.accessToken ||
      state.auth?.user?.accessToken ||
      state.auth?.token ||
      localStorage.getItem("token")
  );
  const [clientOptions, setClientOptions] = useState([]);
  const [loadingClients, setLoadingClients] = useState(false);

  const fetchClients = async (search = "") => {
    if (!token) return;
    setLoadingClients(true);
    try {
      const filter = search ? `&search=${encodeURIComponent(search)}` : "";
      const res = await clientsService.getClients(token, 1, 25, filter);
      setClientOptions(res.data?.results || []);
    } catch {
      // silent
    } finally {
      setLoadingClients(false);
    }
  };
  const debouncedClientSearch = useCallback(_debounce(fetchClients, 300), [token]);

  useEffect(() => {
    if (current === 1 && showFullForm) {
      getCarsApi();
    }
  }, [current, showFullForm]);

  useEffect(() => {
    if (setForm) setForm(form);
  }, [form, setForm]);

  useEffect(() => {
    getCarsApi("", brand);
    setDisableModels(!brand?.length);
  }, [brand]);

  useEffect(() => {
    if (brand?.length) form.setFieldValue("brand", brand);
    if (model?.length) form.setFieldValue("model", model);
  }, [brand, model, form]);

  const validateCarPlate = async (_, value) => {
    const carPlateRegex = /^[a-zA-Z]{3}\d{3}$/;
    if (!value || carPlateRegex.test(value.trim())) return Promise.resolve();
    return Promise.reject("Ingresa una placa válida (3 letras seguidas de 3 números, ej. ABC123).");
  };

  const handleDebounceFn = (inputValue, selectedBrand) => {
    getCarsApi(inputValue, selectedBrand);
  };
  const debounceFn = useCallback(_debounce(handleDebounceFn, 300), []);

  useEffect(() => {
    if (car) {
      const associatedClients = Array.isArray(car.clients) ? car.clients : [];
      form.setFieldsValue({
        plate: car.plate,
        vin: car.vin,
        brand: car.brand,
        model: car.model,
        year: car.year ? dayjs(String(car.year)) : undefined,
        color: car.color,
        trim: car.trim,
        bodyType: car.bodyType,
        paintCode: car.paintCode,
        paintFinish: car.paintFinish,
        engineType: car.engineType,
        transmission: car.transmission,
        equipmentNotes: car.equipmentNotes,
        clients: associatedClients.map((client) =>
          typeof client === "object" ? client._id : client
        ),
      });
      setClientOptions((current) => {
        const existingIds = new Set(current.map((client) => client._id));
        return [
          ...associatedClients.filter(
            (client) =>
              typeof client === "object" &&
              client._id &&
              !existingIds.has(client._id)
          ),
          ...current,
        ];
      });
    } else {
      form.resetFields();
    }
  }, [car, isEditing, form]);

  // Preselect client if passed via URL
  useEffect(() => {
    if (preselectedClientId) {
      form.setFieldValue("clients", [preselectedClientId]);
      fetchClients();
    }
  }, [preselectedClientId, form]);

  return (
    <Form
      form={form}
      layout="vertical"
      name="car"
      disabled={!isEditing}
      onFieldsChange={() => setIsChanged && setIsChanged(true)}
      autoComplete="off"
    >
      {/* Client association */}
      <Form.Item label="Cliente(s) Asociado(s)" name="clients">
        <Select
          mode="multiple"
          showSearch
          filterOption={false}
          allowClear
          loading={loadingClients}
          placeholder="Buscar y asociar cliente(s)..."
          onSearch={debouncedClientSearch}
          onFocus={() => !clientOptions.length && fetchClients()}
          options={clientOptions.map((c) => ({
            value: c._id,
            label: `${c.name} ${c.surname || ""} (${c.telephone_number || c.email || ""})`,
          }))}
        />
      </Form.Item>

      <Divider orientation="left" className="!text-xs !text-slate-500 !mt-0">
        Datos del Vehículo
      </Divider>

      <Row gutter={[16, 0]}>
        <Col xs={24} sm={12}>
          <Form.Item
            label="Placa"
            name="plate"
            rules={[
              { required: true, message: "La placa es obligatoria" },
              { validator: validateCarPlate },
            ]}
          >
            <Input placeholder="Ej. ABC123" className="uppercase" maxLength={6} />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item
            label={
              <span className="flex items-center gap-1.5">
                VIN / Chasis
                <Popover content="Se encuentra en la cara frontal de la licencia de tránsito.">
                  <InfoCircleOutlined className="text-slate-400 cursor-pointer" />
                </Popover>
              </span>
            }
            name="vin"
          >
            <Input placeholder="17 caracteres (opcional)" maxLength={17} />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={[16, 0]}>
        <Col xs={24} sm={8}>
          <Form.Item
            label="Marca"
            name="brand"
            rules={[{ required: true, message: "La marca es obligatoria" }]}
          >
            <AutoComplete
              allowClear
              placeholder="Seleccionar o escribir marca"
              options={carBrands}
              onSearch={(val) => debounceFn(val, "")}
              onChange={(val) => {
                setBrand(val || "");
                setModel("");
              }}
            />
          </Form.Item>
        </Col>
        <Col xs={24} sm={8}>
          <Form.Item
            label="Modelo"
            name="model"
            rules={[{ required: true, message: "El modelo es obligatorio" }]}
          >
            <AutoComplete
              allowClear
              disabled={disableModels && !car?.model}
              placeholder="Seleccionar o escribir modelo"
              options={carModels}
              onSearch={(val) => debounceFn(val, brand)}
              onChange={(val) => setModel(val || "")}
            />
          </Form.Item>
        </Col>
        <Col xs={24} sm={8}>
          <Form.Item
            label="Año"
            name="year"
            rules={[{ required: true, message: "El año es obligatorio" }]}
          >
            <DatePicker picker="year" className="w-full" placeholder="Seleccionar año" />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={[16, 0]}>
        <Col xs={24} sm={12}>
          <Form.Item label="Color" name="color">
            <Input placeholder="Ej. Blanco Perla" />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item label="Versión / Trim" name="trim">
            <Input placeholder="Ej. VX-L, Sport, Limited" />
          </Form.Item>
        </Col>
      </Row>

      {showFullForm && (
        <>
          <Divider orientation="left" className="!text-xs !text-slate-500">
            Especificaciones Técnicas (Opcional)
          </Divider>
          <Row gutter={[16, 0]}>
            <Col xs={24} sm={8}>
              <Form.Item label="Carrocería" name="bodyType">
                <Select
                  allowClear
                  placeholder="Tipo"
                  options={[
                    { value: "sedan", label: "Sedán" },
                    { value: "suv", label: "SUV" },
                    { value: "pickup", label: "Pickup" },
                    { value: "hatchback", label: "Hatchback" },
                    { value: "coupe", label: "Coupé" },
                    { value: "van", label: "Van / Utilitario" },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item label="Código de Pintura" name="paintCode">
                <Input placeholder="Ej. 070" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item label="Acabado de Pintura" name="paintFinish">
                <Select
                  allowClear
                  placeholder="Acabado"
                  options={[
                    { value: "solid", label: "Sólido" },
                    { value: "metallic", label: "Metálico" },
                    { value: "pearl", label: "Tricapa / Perlado" },
                    { value: "matte", label: "Mate" },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={[16, 0]}>
            <Col xs={24} sm={12}>
              <Form.Item label="Motor" name="engineType">
                <Input placeholder="Ej. 2.8L Turbo Diésel" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Transmisión" name="transmission">
                <Select
                  allowClear
                  placeholder="Seleccionar"
                  options={[
                    { value: "automatic", label: "Automática" },
                    { value: "manual", label: "Manual" },
                    { value: "cvt", label: "CVT" },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item label="Notas de Equipamiento" name="equipmentNotes">
            <Input.TextArea
              rows={2}
              placeholder="Sensores de parqueo, cámara 360, ADAS, etc."
            />
          </Form.Item>
        </>
      )}
    </Form>
  );
}

export default CarForm;
