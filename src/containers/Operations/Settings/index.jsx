import SettingsMenu from "../../../components/operations/Settings/SettingsMenu";
import EmployeesList from "../../../components/operations/Settings/Employees/EmployeesList";
import { useState } from "react";
import { FaCog, FaUsers } from "react-icons/fa";
import BuilderBotSettings from "../../../components/operations/Settings/Builderbot";
import UserSettingsContainer from "./User";
import InventorySettingsContainer from "./Inventory";
import ServicesSettingsContainer from "./Services";
import OperationsCatalogSettingsContainer from "../../../components/operations/Settings/OperationsCatalog";
import LaborRatesSettingsContainer from "./LaborRates";

function OperationSettingsContainer() {
  const [title, setTitle] = useState({
    key: "employees",
    label: "Empleados",
    icon: <FaUsers />,
  });

  const onSelectMenuOption = (key) => {
    switch (key) {
      case "employees":
        return <EmployeesList />;
      case "whatsapp-bot":
        return <BuilderBotSettings />;
      case "user":
        return <UserSettingsContainer />;
      case "inventory":
        return <InventorySettingsContainer />;
      case "services":
        return <ServicesSettingsContainer />;
      case "operations-catalog":
        return <OperationsCatalogSettingsContainer />;
      case "labor-rates":
        return <LaborRatesSettingsContainer />;
    }
  };

  return (
    <>
      <h1 className="text-3xl font-semibold mb-5 text-red-700 flex items-center">
        <FaCog className="mr-2" />
        Configuración
      </h1>
      <div className="flex flex-col md:flex-row gap-4">
        <SettingsMenu
          setTitle={setTitle}
          onSelectMenuOption={onSelectMenuOption}
        />

        <div className="w-full min-w-0 flex-1">
          <div className="w-full min-w-0">
            <h1 className="text-2xl font-semibold mb-5 text-red-700 flex gap-2 items-center">
              {title.icon}
              {title.label}
            </h1>
            {onSelectMenuOption(title.key)}
          </div>
        </div>
      </div>
    </>
  );
}

export default OperationSettingsContainer;
