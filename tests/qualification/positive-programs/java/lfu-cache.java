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
int cap=(int)num(d.get("capacity")),min=0;Map<Long,Long>values=new HashMap<>();Map<Long,Integer>freq=new HashMap<>();Map<Integer,LinkedHashSet<Long>>groups=new HashMap<>();List<Object>out=new ArrayList<>();for(Object raw:list(d.get("operations"))){Map<String,Object>o=obj(raw);long key=num(o.get("key"));boolean get=str(o.get("op")).equals("get");if(get&&!values.containsKey(key)){out.add(-1);continue;}if(cap==0){out.add(get?-1:null);continue;}if(values.containsKey(key)){int f=freq.get(key);LinkedHashSet<Long>g=groups.get(f);g.remove(key);if(g.isEmpty()&&min==f)min++;freq.put(key,f+1);groups.computeIfAbsent(f+1,x->new LinkedHashSet<>()).add(key);if(!get)values.put(key,num(o.get("value")));}else{if(values.size()==cap){LinkedHashSet<Long>g=groups.get(min);long victim=g.iterator().next();g.remove(victim);values.remove(victim);freq.remove(victim);}values.put(key,num(o.get("value")));freq.put(key,1);groups.computeIfAbsent(1,x->new LinkedHashSet<>()).add(key);min=1;}out.add(get?values.get(key):null);}return out;
    }
}
