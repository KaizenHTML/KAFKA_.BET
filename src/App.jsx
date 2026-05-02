import axios from 'axios';
import { toast } from 'sonner';
import { useState, useEffect } from 'react';

import './App.css';


const BettingApp = () => {

  // Status
  const [bet, setBet] = useState({ amount: '', team: '' });
  const [screen, setscreen] = useState([]);
  const [isOnLine, setIsOnLine] = useState(false);
  const [ticket, setTicket] = useState(null);
  const [isLive, setIsLive] = useState(false);

  const [game, setGame] = useState({
    id: '',
    teamA: 'Cargando...',
    teamB: 'Cargando...',
    marcador: '0 - 0',
    minuto: 0,
    cuotaA: 0,
    cuotaB: 0
  });


  // Get Data Bet
  useEffect (() =>{

    const getDataBet = async () => {

      const response = await axios.get('http://26.3.80.1:8000/api/v1/partido/actual')
      
      const data = response.data.data;

      setGame({
        id: data.match_id,
        teamA: data.home_team,
        teamB: data.away_team,
        marcador: "0 - 0", 
        minuto: 0,
        cuotaA: data.initial_odds.home,
        cuotaB: data.initial_odds.away
      })
    };
    getDataBet();
  }, []);



  // Checking Status
  const CheckingStatus = async () => {

    try {

      const response = await axios.get('http://26.3.80.1:8000/api/v1/status');

      if (response.status === 200) {
         setIsOnLine(true);
      } 


    } catch (error) {
      setIsOnLine(false);
      console.error('ERRORES CAPTURADOS', error);
    }
  };

  

  // Connecting With Web Socket
  useEffect(() => {

    const CheckingConnection = async () => { 
      await CheckingStatus(); 
    };
    CheckingConnection();

    const timeInterval = setInterval (() => {
      CheckingConnection()
    }, 5000);


    const socket = new WebSocket('ws://26.3.80.1:8000/ws/notifications');

    socket.onmessage = (event) => {

      const data = JSON.parse(event.data);

      
      let newNotification = "";

      if (data.type === "MATCH_START") {
        newNotification = `${data.match} - ${data.league}`;

      } else if (data.type === "MATCH_EVENT") {
        newNotification = `Min ${data.minute}: ${data.description} (${data.score})`;

      } else if (data.type === "MATCH_FINISH") {
        newNotification = `FINAL: ${data.final_score}. Ganador: ${data.winning_team}`;
      }


      if (newNotification) {
        setscreen((oldNotification) => [newNotification, ...oldNotification].slice(0, 5));
      }

      
      if (data.type === "MATCH_EVENT" && data.new_odds) {
        setGame(oldNotification => ({
          ...oldNotification,
          marcador: data.score,      
          minuto: data.minute,       
          cuotaA: data.new_odds.home, 
          cuotaB: data.new_odds.away 
        }));
      }
    };


    return () => {
      socket.close();
      clearInterval(timeInterval); 
    }
  }, []);

    
   
  // Send Bet
  const sendBet = async (event) => {

    event.preventDefault();

    if (!bet.amount || !bet.team) {
        toast.error("Completa todos los datos de la apuesta.");
        return;
    }

    if (Number(bet.amount) < 5000) {
       toast.error('Debes de hacer una apuesta de minimo $5.000 pesos.');
       return;
    }


    const betData = {
      user_id: 'Ingeniero Esteban',
      match_id: game.id,
      amount: parseFloat(bet.amount),
      prediction: bet.team === game.teamA ? "Local" : "Visitante",
      odds: bet.team === game.teamA ? game.cuotaA : game.cuotaB
    };

    try {

      const response = await axios.post(' http://26.3.80.1:8000/api/v1/apostar', betData);

      if (response.status === 200) {
        setTicket({
          equipo: bet.team,
          monto: response.data.operation.bet_amount,
          ganancia: response.data.operation.potential_payout,
          cuota: response.data.operation.selected_odds
        });

        toast.success('Apuesta realizada con éxito.');
      }

      setBet({ ...bet, amount: '' });

    } catch (error) {
      console.error("ERRORES CAPTURADOS", error);
    }
  };



  // Match Simulation
  const MatchSimulation = async () => {
    
    setIsLive(true);

    try {

      await axios.post('http://26.3.80.1:8000/api/v1/simular-partido');

      toast.success('El partido está en curso.');

    } catch (error) {
      setIsLive(false);
      console.error('ERRORES CAPTURADOS:', error);
    }
  };



  return (

    <div className="Layout">

      <nav className="Navbar">

        <h1> KAFKA <span> BETS </span> </h1>

        <div className="status-container">
          <div className="live-indicator">
            <span className={isOnLine ? 'pulse_success' : 'pulse_failed'}></span>
            {isOnLine ? 'LIVE' : 'OFFLINE'}
          </div>
        </div>

      </nav>

      <main className="grid">

        <div className="Card Main-Card">
          
          <div className="match-header">
            <span className="minuto-tag">MIN {game.minuto}'</span>
            <h2 className="marcador-display">{game.marcador}</h2>
          </div>
          
          <div className="match-container">

            <div className={`Team-Box ${bet.team === game.teamA ? 'selected' : ''}`} onClick={() => setBet({...bet, team: game.teamA})}>
              <span className="Team-Name">{game.teamA}</span>
              <span className="Odds">{game.cuotaA}</span>
            </div>
            
            <div className="vs"> VS </div>

            <div className={`Team-Box ${bet.team === game.teamB ? 'selected' : ''}`} onClick={() => setBet({...bet, team: game.teamB})}>
              <span className="Team-Name">{game.teamB}</span>
              <span className="Odds">{game.cuotaB}</span>
            </div>

          </div>

          <form onSubmit={sendBet} className="Form-Bet">

            <input 
              type="number" 
              placeholder="¿Cuánto quieres apostar?" 
              value={bet.amount}
              onChange={(e) => setBet({...bet, amount: e.target.value})}
            />
            <button type="submit" className={isLive ? 'Btn Btn-Disable' : 'Btn'} disabled={isLive}> CONFIRMAR APUESTA </button>

          </form>

          <button className={!ticket ? 'Btn Btn-Disable' : 'Btn'} onClick={MatchSimulation} disabled={!ticket}> INICIAR PARTIDO </button>

          {ticket && (

            <div className='Encapsulated-Ticket'>
              <p> <span> Equipo: {ticket.equipo}</span> </p>
              <p> <span> Monto: {ticket.monto}</span>  </p> 
              <p> <span> Ganancia: {ticket.ganancia}</span> </p>
              <p> <span> Cuota: {ticket.cuota}</span> </p>
            </div> 
          )}
          
        </div>

        <div className="Card side-card">

          <h2> Eventos en Tiempo Real </h2>

          {screen.map((msg, i) => (

            <div key={i} className="Feed-Message">
              <span className="Dot"></span>
              <p> {msg} </p>
            </div>
          ))}
        </div>

    
      </main>

    </div>
  );
};

export default BettingApp;