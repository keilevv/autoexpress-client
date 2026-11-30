import { useEffect } from "react";
import { Form, Input, DatePicker, Row, Col } from "antd";
import dayjs from "dayjs";

function ClientForm({
  setForm,
  setIsChanged,
  showFullForm = true,
  client,
  isEditing = true,
}) {
  const [form] = Form.useForm();

  useEffect(() => {
    if (setForm) setForm(form);
  }, [form, setForm]);

  const validatePhoneNumber = async (_, value) => {
    const phoneNumberRegex = /^(?:\d{6,12})$/;
    if (!value || phoneNumberRegex.test(value.trim())) return Promise.resolve();
    return Promise.reject("Ingresa un número de teléfono válido (6 a 12 dígitos).");
  };

  const validateCountryId = async (_, value) => {
    const idRegex = /^[0-9A-Za-z-]{6,15}$/;
    if (!value || idRegex.test(value.trim())) return Promise.resolve();
    return Promise.reject("Ingresa un documento de identidad válido.");
  };

  useEffect(() => {
    if (client) {
      form.setFieldsValue({
        name: client.name,
        surname: client.surname,
        lastname: client.lastname,
        country_id: client.country_id,
        email: client.email,
        telephone_number: client.telephone_number,
        birthday: client.birthday ? dayjs(client.birthday, "DD/MM/YYYY", true) : undefined,
      });
    } else {
      form.resetFields();
    }
  }, [client, isEditing, form]);

  return (
    <Form
      form={form}
      layout="vertical"
      name="client"
      disabled={!isEditing}
      onFieldsChange={() => setIsChanged && setIsChanged(true)}
      autoComplete="off"
    >
      <Row gutter={[16, 0]}>
        <Col xs={24} sm={8}>
          <Form.Item
            label="Nombre(s)"
            name="name"
            rules={[{ required: true, message: "El nombre es obligatorio" }]}
          >
            <Input placeholder="Ej. Carlos" />
          </Form.Item>
        </Col>
        <Col xs={24} sm={8}>
          <Form.Item
            label="Primer Apellido"
            name="surname"
            rules={[{ required: true, message: "El primer apellido es obligatorio" }]}
          >
            <Input placeholder="Ej. Ramírez" />
          </Form.Item>
        </Col>
        <Col xs={24} sm={8}>
          <Form.Item
            label="Segundo Apellido"
            name="lastname"
            rules={[{ required: true, message: "El segundo apellido es obligatorio" }]}
          >
            <Input placeholder="Ej. Gómez" />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={[16, 0]}>
        <Col xs={24} sm={12}>
          <Form.Item
            label="Documento de Identidad"
            name="country_id"
            rules={[
              { required: true, message: "El documento es obligatorio" },
              { validator: validateCountryId },
            ]}
          >
            <Input placeholder="Ej. 1020304050" />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item
            label="Teléfono"
            name="telephone_number"
            rules={[
              { required: true, message: "El teléfono es obligatorio" },
              { validator: validatePhoneNumber },
            ]}
          >
            <Input placeholder="Ej. 3001234567" />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={[16, 0]}>
        <Col xs={24} sm={12}>
          <Form.Item
            label="Correo Electrónico"
            name="email"
            rules={[
              { required: true, message: "El correo es obligatorio" },
              { type: "email", message: "Ingresa un correo válido" },
            ]}
          >
            <Input placeholder="correo@ejemplo.com" />
          </Form.Item>
        </Col>
        {showFullForm && (
          <Col xs={24} sm={12}>
            <Form.Item label="Fecha de Nacimiento" name="birthday">
              <DatePicker format="DD/MM/YYYY" className="w-full" placeholder="DD/MM/AAAA" />
            </Form.Item>
          </Col>
        )}
      </Row>
    </Form>
  );
}

export default ClientForm;
