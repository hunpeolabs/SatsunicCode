import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
static List<long[]> intervals(Object raw){List<long[]> a=new ArrayList<>();for(Object x:list(raw))a.add(arr(x));return a;}
static List<Object> ranges(List<long[]> a){List<Object> out=new ArrayList<>();for(long[] r:a)out.add(boxed(r));return out;}

    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
TreeMap<Long,Long> ranges=new TreeMap<>();List<Object> out=new ArrayList<>();for(Object raw:list(d.get("operations"))){Map<String,Object> o=obj(raw);if(str(o.get("op")).equals("getIntervals")){List<Object> rs=new ArrayList<>();for(var e:ranges.entrySet())rs.add(List.of(e.getKey(),e.getValue()));out.add(rs);continue;}long x=num(o.get("value"));var lo=ranges.floorEntry(x);if(lo!=null&&lo.getValue()>=x){out.add(null);continue;}var hi=ranges.ceilingEntry(x);long start=x,end=x;if(lo!=null&&lo.getValue()+1==x){start=lo.getKey();ranges.remove(start);}if(hi!=null&&hi.getKey()==x+1){end=hi.getValue();ranges.remove(hi.getKey());}ranges.put(start,end);out.add(null);}return out;
    }
}
