import React, { useContext, useState } from 'react';
import classes from "./orders.module.css";
import LayOut from '../../Components/LayOut/LayOut';
import { DataContext } from "../../Components/DataProvider/DataProvider";
import ProductCard from '../../Components/Product/ProductCard';
import CurrencyFormat from '../../Components/CurrencyFormat/CurrencyFormat';
import { useNavigate } from 'react-router-dom';
import { Type } from '../../Utility/action.type';
import { db } from '../../Utility/firebase';
import { collection, setDoc, doc } from 'firebase/firestore';

const Payment = () => {
  const [{ user, basket }, dispatch] = useContext(DataContext);
  const [processing, setProcessing] = useState(false);
  const totalItem = basket?.reduce((amount, item) => amount + item.amount, 0);
  const total = basket.reduce((amount, item) => amount + item.price * item.amount, 0);
  const navigate = useNavigate();

  const handlePayment = async (e) => {
    e.preventDefault();

    if (!user) {
      alert("Please log in to place an order.");
      return;
    }

    try {
      setProcessing(true);

      // Fake payment processing
      await new Promise(resolve => setTimeout(resolve, 1000));
      alert(`Payment of $${total.toFixed(2)} processed successfully!`);

      // Save order to Firestore
      const fakeOrderId = `ORDER-${Date.now()}`;
      await setDoc(
        doc(collection(db, "user"), user.uid, "orders", fakeOrderId),
        {
          basket: basket,
          amount: total,
          created: Date.now()
        }
      );

      // Empty basket
      dispatch({ type: Type.EMPTY_BASKET });

      // Navigate to Orders page
      navigate("/orders", { state: { msg: "You have placed a new order" } });

    } catch (error) {
      console.error("Error saving order:", error);
      alert("Something went wrong. Please try again.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <LayOut>
      <div className={classes.payment_header}>
        Checkout ({totalItem}) items
      </div>
      <hr />
      <section className={classes.payment}>
        <div className={classes.flex}>
          <h3>Delivery Address</h3>
          <div>
            <div>{user?.email}</div>
            <div>123 React Lane</div>
            <div>Chicago, IL</div>
          </div>
        </div>

        <div className={classes.flex}>
          <h3>Review items and Delivery</h3>
          <div>
            {basket?.map((item) => (
              <ProductCard key={item.id} product={item} flex={true} />
            ))}
          </div>
        </div>
        <hr />

        <div className={classes.flex}>
          <h3>Payment Methods</h3>
          <div className={classes.payment_card_container}>
            <div className={classes.payment_details}>
              <form onSubmit={handlePayment}>
                <div className={classes.payment_price}>
                  <div>
                    <span style={{ display: "flex", gap: "10px" }}>
                      <p>Total Order |</p> <CurrencyFormat amount={total} />
                    </span>
                  </div>
                  <button type="submit" disabled={processing}>
                    {processing ? "Processing..." : "Pay now"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>
    </LayOut>
  );
};

export default Payment;
