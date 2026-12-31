import { Link } from 'react-router-dom';
import { orderPolicies } from '../orderPolicies';

export default function OrderPolicyDetails() {
  return (
    <div className="be-footer-accordion">
      {orderPolicies.map(({ title, detail }) => (
        <details key={title}>
          <summary>{title}</summary>
          <p>{detail}</p>
        </details>
      ))}
      <p>These windows apply to standard requests. For a defective, incorrect, or late delivery, <Link to="/help">contact support</Link>.</p>
    </div>
  );
}
