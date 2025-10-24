import React, { useContext, useState } from "react";
import classes from "./payment.module.css";
import LayOut from "../../Components/LayOut/LayOut";
import { DataContext } from "../../Components/DataProvider/DataProvider";
import ProductCard from "../../Components/Product/ProductCard";
import CurrencyFormat from "../../Components/CurrencyFormat/CurrencyFormat";
import { useNavigate } from "react-router-dom";
import { Type } from "../../Utility/action.type";
import { db } from "../../Utility/firebase";
import { collection, setDoc, doc } from "firebase/firestore";
import { useStripe, useElements, CardElement } from "@stripe/react-stripe-js";
import { stripePromise } from "../../Utility/stripe";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const Payment = () => {
  const [{ user, basket }, dispatch] = useContext(DataContext);
  const navigate = useNavigate();
  const total = basket.reduce((amount, item) => item.price * item.amount + amount, 0);
  const stripe = useStripe();
  const elements = useElements();
  const [processing, setProcessing] = useState(false);
  const [cardError, setCardError] = useState("");

  const handleChange = (e) => {
    e?.error?.message ? setCardError(e.error.message) : setCardError("");
  };

  const handlePayment = async (e) => {
    e.preventDefault();

    if (!user) {
      toast.error("Please log in to place an order.");
      return;
    }

    setProcessing(true);

    try {
      const response = await fetch(`${import.meta.env.VITE_SERVER_URL}/payment/create?total=${total * 100}`, {
        method: "POST",
      });
      const data = await response.json();
      const clientSecret = data.clientSecret;

      const result = await stripe.confirmCardPayment(clientSecret, {
        payment_method: { card: elements.getElement(CardElement) },
      });

      if (result.error) {
        setCardError(result.error.message);
        toast.error(result.error.message);
        setProcessing(false);
        return;
      }

      // Payment successful: save order to Firestore
      await setDoc(doc(collection(db, "user", user.uid, "orders"), result.paymentIntent.id), {
        basket,
        amount: result.paymentIntent.amount,
        created: result.paymentIntent.created,
      });

      dispatch({ type: Type.EMPTY_BASKET });
      toast.success("Payment successful!");
      setProcessing(false);
      navigate("/orders");
    } catch (err) {
      console.error(err);
      toast.error("Something went wrong during payment.");
      setProcessing(false);
    }
  };

  return (
    <LayOut>
      <ToastContainer />
      <div className={classes.payment_header}>Checkout ({basket.length}) items</div>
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
            {basket.map((item) => (
              <ProductCard key={item.id} product={item} flex={true} />
            ))}
          </div>
        </div>
        <hr />

        <div className={classes.flex}>
          <h3>Payment Methods</h3>
          <div className={classes.payment_card_container}>
            <form onSubmit={handlePayment} className={classes.payment_details}>
              {cardError && <small style={{ color: "red" }}>{cardError}</small>}
              <CardElement onChange={handleChange} />
              <div className={classes.payment_price}>
                <CurrencyFormat amount={total} />
                <button type="submit" disabled={processing || !stripe}>
                  {processing ? "Processing..." : "Pay Now"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>
    </LayOut>
  );
};

export default Payment;
