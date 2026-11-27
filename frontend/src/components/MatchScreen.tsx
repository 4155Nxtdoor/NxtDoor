import type { Profile } from '../types/profile';
import { Card } from '../components/Card';
import Confetti from 'react-confetti'

// use npm install react-confetti
interface MatchScreenProperties {
    currentUser: Profile;
    matchedUser: Profile;
    previousMatches: Profile[];
}
export function MatchScreen({
    currentUser, 
    matchedUser, 
    previousMatches 
}: MatchScreenProperties) {
    const [myPhoto] = currentUser.photoUrls;
    const [theirPhoto] = matchedUser.photoUrls;

    return (
        <Card className="match-screen">
            <Confetti recycle={false} numberOfPieces={200} />
            <h1>🎉 IT'S A MATCH! 🎉</h1>
            <p>You both matched with each other!</p>
            <div className="match-avatars">
                <div>
                    <img src={myPhoto} alt={currentUser.name} />
                    <span>{currentUser.name}</span>
                </div>
                <span>+</span>
                <div>
                    <img src={theirPhoto} alt={matchedUser.name} />
                    <span>{matchedUser.name}</span>
                </div>
            </div>
            <button>Start Chatting</button>
            <div className="previous-matches">
                <h2>Your Matches</h2>
                <ul>
                    {previousMatches.map((match) => (
                        <li key={match.id}>
                            <img src={match.photoUrls[0]} alt={match.name} />
                            <span>{match.name}</span>
                            <span>💬</span>
                        </li>
                    ))}
                </ul>
            </div>
        </Card>
    );
}