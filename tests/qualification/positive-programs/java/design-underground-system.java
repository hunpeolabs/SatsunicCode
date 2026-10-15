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
Map<Long,Map<String,Object>>active=new HashMap<>();Map<List<String>,long[]>routes=new HashMap<>();List<Object>out=new ArrayList<>();for(Object raw:list(d.get("operations"))){Map<String,Object>o=obj(raw);String op=str(o.get("op"));if(op.equals("checkIn")){active.put(num(o.get("id")),o);out.add(null);}else if(op.equals("checkOut")){Map<String,Object>start=active.remove(num(o.get("id")));List<String>key=Arrays.asList(str(start.get("station")),str(o.get("station")));long[]r=routes.computeIfAbsent(key,k->new long[2]);r[0]+=num(o.get("time"))-num(start.get("time"));r[1]++;out.add(null);}else{long[]r=routes.get(Arrays.asList(str(o.get("from")),str(o.get("to"))));if(r==null)out.add(null);else{Map<String,Object>v=new LinkedHashMap<>();v.put("totalTime",r[0]);v.put("tripCount",r[1]);out.add(v);}}}return out;
    }
}
