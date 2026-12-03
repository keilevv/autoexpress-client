import { useEffect, useState, useCallback } from "react";
import { useSelector } from "react-redux";
import carsService from "../services/cars";
import { throwError } from "../helpers";

function useCars() {
  const auth = useSelector((state) => state.auth);
  const [cars, setCars] = useState([]);
  const [carBrands, setCarBrands] = useState([]);
  const [carModels, setCarModels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [car, setCar] = useState(null);
  const [count, setCount] = useState(0);

  const getCars = useCallback((page = 1, limit = 10, filter = "") => {
    setLoading(true);
    carsService
      .getCarsList(auth.accessToken, page, limit, filter)
      .then((response) => {
        setLoading(false);
        setCount(response.data.count);
        setCars(response.data.results);
      })
      .catch((err) => {
        setLoading(false);
      });
  }, []);

  const getCar = useCallback((carId) => {
    setLoading(true);
    carsService
      .getCar(auth.accessToken, carId)
      .then((response) => {
        setLoading(false);
        setCar(response.data.results);
      })
      .catch((err) => {
        setLoading(false);
      });
  }, []);

  function getCarListByPlate(plateValue) {
    setLoading(true);
    carsService
      .getCarListByPlate(auth.accessToken, plateValue)
      .then((response) => {
        setLoading(false);
        setCars(response.data.results);
      })
      .catch((err) => {
        setLoading(false);
      });
  }

  const createCar = useCallback((payload) => {
    setLoading(true);
    return carsService
      .createCar(payload)
      .then((response) => {
        setLoading(false);
        return response;
      })
      .catch((err) => {
        setLoading(false);
        throwError(err.response.data.message);
      });
  }, []);

  async function getCarsApi(value = "", brand = "") {
    setLoading(true);
    const token =
      auth?.accessToken ||
      auth?.user?.accessToken ||
      auth?.token ||
      localStorage.getItem("token");
    const externalRequest = brand
      ? carsService.getCarModelsWithApi(value, brand)
      : carsService.getCarBrandsWithApi(value);
    const catalogRequest = token
      ? carsService.getCarCatalog(token, brand)
      : Promise.resolve({ data: { results: {} } });

    try {
      const [externalResult, catalogResult] = await Promise.allSettled([
        externalRequest,
        catalogRequest,
      ]);
      const externalItems =
        externalResult.status === "fulfilled"
          ? externalResult.value.data?.results || []
          : [];
      const catalog =
        catalogResult.status === "fulfilled"
          ? catalogResult.value.data?.results || {}
          : {};
      const search = value.trim().toLocaleLowerCase();
      const remoteValues = externalItems.map((item) =>
        brand ? item.model : item.make
      );
      const storedValues = brand ? catalog.models : catalog.brands;
      const optionsByName = new Map();

      [...remoteValues, ...(storedValues || [])]
        .filter((name) => typeof name === "string" && name.trim())
        .filter((name) => !search || name.toLocaleLowerCase().includes(search))
        .forEach((name) => {
          const normalized = name.trim();
          const key = normalized.toLocaleLowerCase();
          if (!optionsByName.has(key)) {
            optionsByName.set(key, { value: normalized, label: normalized });
          }
        });

      const options = [...optionsByName.values()];
      if (brand) setCarModels(options);
      else setCarBrands(options);
    } finally {
      setLoading(false);
    }
  }

  const getCarByPlate = useCallback((countryId, clientId) => {
    setLoading(true);
    return carsService
      .getCarByPlate(countryId, clientId)
      .then((response) => {
        setCar(response.data.results);
        setLoading(false);
        return response;
      })
      .catch((err) => {
        setCar(null);
        setLoading(false);
        throwError(err.response.data.message);
      });
  }, []);

  const updateCar = useCallback((carId, payload) => {
    setLoading(true);
    const token =
      auth?.accessToken ||
      auth?.user?.accessToken ||
      auth?.token ||
      localStorage.getItem("token");
    return carsService
      .updateCar(carId, payload, token)
      .then((response) => {
        setCar(response.data.results);
        setLoading(false);
        return response;
      })
      .catch((err) => {
        setLoading(false);
        throwError(err.response.data.message);
      });
  }, []);

  return {
    cars,
    car,
    carBrands,
    loading,
    carModels,
    count,
    getCar,
    getCars,
    getCarsApi,
    createCar,
    getCarByPlate,
    updateCar,
    getCarListByPlate,
  };
}

export default useCars;
