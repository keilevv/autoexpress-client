import { useEffect, useState } from "react";
import { getFilterString } from "../../../helpers";
/* Hooks*/
import useCars from "../../../hooks/useCars";
/* Components */
import CarsTable from "../../../components/operations/Cars/CarsTable";
import TableActions from "../../../components/operations/TableActions";
import { useSelector } from "react-redux";
import { Tabs, Button } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import "./style.css";

function CarsContainer() {
  const [currentTab, setCurrentTab] = useState("active");
  const user = useSelector((state) => state.auth.user);
  const [searchValue, setSearchValue] = useState(null);
  const { cars, count, getCars, loading } = useCars();
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });

  const items = [
    {
      key: "active",
      label: <p className="font-semibold text-base">Activos</p>,
      children: (
        <div className="bg-gray-100 rounded-lg">
          <CarsTable
            pagination={pagination}
            setPagination={setPagination}
            cars={cars}
            getCars={getCars}
            loading={loading}
          />
        </div>
      ),
    },
    {
      key: "archived",
      label: <p className="font-semibold text-base">Archivados</p>,
      children: (
        <div className="bg-gray-100 rounded-lg">
          <CarsTable
            pagination={pagination}
            setPagination={setPagination}
            cars={cars}
            getCars={getCars}
            loading={loading}
          />
        </div>
      ),
    },
  ];

  useEffect(() => {
    setPagination({ ...pagination, total: count });
  }, [count]);

  useEffect(() => {
    getCars(
      pagination.current,
      pagination.pageSize,
      `&archived=${currentTab === "archived"}`
    );
  }, [pagination.current, pagination.pageSize, user, currentTab]);

  const handleSearch = (value) => {
    setSearchValue(value);
    getCars(
      pagination.current,
      pagination.pageSize,
      `&archived=${currentTab === "archived"}&plate=${value}`
    );
  };

  const handleApplyFilters = (values) => {
    getCars(
      pagination.current,
      pagination.pageSize,
      `&archived=${currentTab === "archived"}${
        searchValue ? "&plate=" + searchValue : ""
      }${getFilterString(values)}`
    );
  };

  const navigate = useNavigate();
  return (
    <div className="cars-container">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
        <h1 className="text-2xl text-red-700 font-semibold m-0">Autos</h1>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => navigate("/operations/cars/new")}
        >
          Nuevo Vehículo
        </Button>
      </div>
      <TableActions
        tab={currentTab}
        onSearch={handleSearch}
        type="cars"
        onApplyFilters={(values) => {
          handleApplyFilters(values);
        }}
      />

      <Tabs
        activeKey={currentTab}
        items={items}
        onChange={(key) => {
          setCurrentTab(key);
        }}
      />
    </div>
  );
}
export default CarsContainer;
