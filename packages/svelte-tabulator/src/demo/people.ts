import { BehaviorSubject } from 'rxjs';

export interface Person {
    name: string;
    age: number;
    city: string;
    country: string;
    favoriteColor: string;
}

const INITIAL_PEOPLE: readonly Person[] = [
    { name: 'John', age: 20, city: 'New York', country: 'USA', favoriteColor: 'red' },
    { name: 'Jane', age: 25, city: 'Paris', country: 'France', favoriteColor: 'blue' },
    { name: 'Bob', age: 30, city: 'London', country: 'UK', favoriteColor: 'green' },
    { name: 'Alice', age: 35, city: 'Berlin', country: 'Germany', favoriteColor: 'yellow' },
    { name: 'Tom', age: 40, city: 'Tokyo', country: 'Japan', favoriteColor: 'purple' },
    { name: 'Sarah', age: 45, city: 'Moscow', country: 'Russia', favoriteColor: 'orange' },
    { name: 'Mike', age: 50, city: 'Sydney', country: 'Australia', favoriteColor: 'pink' },
    { name: 'Emily', age: 55, city: 'Paris', country: 'France', favoriteColor: 'brown' },
    { name: 'Olivia', age: 60, city: 'London', country: 'UK', favoriteColor: 'black' },
    { name: 'David', age: 65, city: 'Berlin', country: 'Germany', favoriteColor: 'white' },
    { name: 'Emma', age: 70, city: 'Tokyo', country: 'Japan', favoriteColor: 'gray' },
    { name: 'Michael', age: 75, city: 'Moscow', country: 'Russia', favoriteColor: 'purple' },
    { name: 'Lily', age: 80, city: 'Sydney', country: 'Australia', favoriteColor: 'orange' },
    { name: 'William', age: 85, city: 'Paris', country: 'France', favoriteColor: 'pink' },
    { name: 'Sophia', age: 90, city: 'London', country: 'UK', favoriteColor: 'brown' },
];

export function createPeopleStore() {
    // Tabulator mutates row objects, so never hand out the initial ones
    const copyInitialPeople = () => INITIAL_PEOPLE.map((person) => ({ ...person }));
    const people$ = new BehaviorSubject<Person[]>(copyInitialPeople());

    // Names serve as row ids and therefore have to be unique
    const createGuest = (position: number): Person => ({
        name: `Guest ${position}`,
        age: 18,
        city: 'Vienna',
        country: 'Austria',
        favoriteColor: 'teal',
    });

    return {
        data$: people$.asObservable(),
        add(): void {
            people$.next([...people$.value, createGuest(people$.value.length + 1)]);
        },
        increaseAges(): void {
            people$.next(people$.value.map((person) => ({ ...person, age: person.age + 1 })));
        },
        clear(): void {
            people$.next([]);
        },
        reset(): void {
            people$.next(copyInitialPeople());
        },
    };
}

export type PeopleStore = ReturnType<typeof createPeopleStore>;