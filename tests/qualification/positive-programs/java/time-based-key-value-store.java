import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
Map<String,List<Map<String,Object>>>store=new HashMap<>();List<Object>out=new ArrayList<>();for(Object raw:list(d.get("operations"))){Map<String,Object>o=obj(raw);String key=str(o.get("key"));List<Map<String,Object>>a=store.computeIfAbsent(key,k->new ArrayList<>());if(str(o.get("type")).equals("set")){a.add(o);out.add(null);}else{long t=num(o.get("timestamp"));int lo=0,hi=a.size();while(lo<hi){int m=(lo+hi)/2;if(num(a.get(m).get("timestamp"))<=t)lo=m+1;else hi=m;}out.add(lo==0?"":a.get(lo-1).get("value"));}}return out;
    }
}
