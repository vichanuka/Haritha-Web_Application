import React, { useEffect, useState } from "react";
import "./List.css";
import api from "../../lib/api";
import { toast } from "react-toastify";

const List = ({ url }) => {
  const [List, setList] = useState([]);

  const fetchList = async () => {
    const response = await api.get("/plant/list");

    if (response.data.success) {
      setList(response.data.data);
    } else {
      toast.error("Error");
    }
  };
  const removePlant = async (plant) => {
    if (!window.confirm(`Remove "${plant.name}"? This cannot be undone.`)) return;
    const response = await api.post("/plant/remove", { id: plant._id });
    await fetchList();
    if (response.data.success) {
      toast.success(response.data.message);
    } else {
      toast.error(response.data.message || "Error");
    }
  };

  useEffect(() => {
    fetchList();
  }, []);
  return (
    <div className="list add flex-col">
      <p>All Plants List</p>
      <div className="list-table">
        <div className="list-table-format title">
          <b>Image</b>
          <b>Name</b>
          <b>Category</b>
          <b>Price</b>
          <b>Action</b>
        </div>
        {List.map((item) => {
          return (
            <div key={item._id} className="list-table-format">
              <img src={`${url}/images/` + item.image} alt="" />
              <p>{item.name}</p>
              <p>{item.category} </p>
              <p>Rs{item.price}</p>
              <p onClick={() => removePlant(item)} className="cursor">
                X
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default List;
