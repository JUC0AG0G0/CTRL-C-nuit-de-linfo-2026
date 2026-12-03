import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <>
      <h1>Hello world</h1>
      <p>
        <Link to="/exploration">Explorer la planète</Link>
      </p>
    </>
  );
}
