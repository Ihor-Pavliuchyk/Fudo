import type {Metadata} from 'next';
import {CommunitiesIndex} from '@/features/communities/client';
export const metadata:Metadata={title:'Спільноти · Fudo',description:'Знаходь своїх людей та приєднуйся до відкритих наборів.'};
export default function Page(){return <CommunitiesIndex/>;}
