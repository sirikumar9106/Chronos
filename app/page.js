import Aurora from '../components/Aurora';
import Logo from '../components/Logo';

export default function Home() {
  return (
    <>
      <Aurora />
      <main className="home">
        <header className="top">
          <Logo />
        </header>
      </main>
    </>
  );
}
